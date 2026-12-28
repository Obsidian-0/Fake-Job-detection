import json
from pathlib import Path
from typing import Optional

import joblib
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from fakejob import clean_text, explain

BASE = Path(__file__).parent

CAT_COLS = ["employment_type", "required_experience", "required_education", "industry", "function"]
BIN_COLS = ["telecommuting", "has_company_logo", "has_questions"]


def load(mode):
    pipe = joblib.load(BASE / f"model_{mode}.joblib")
    meta = json.loads((BASE / f"model_{mode}.json").read_text())
    return pipe, meta


# both pipelines are loaded once at startup
models = {mode: load(mode) for mode in ("text_only", "full")}

app = FastAPI(title="Fake job posting checker")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],   # default Vite dev server
    allow_methods=["*"],
    allow_headers=["*"],
)


class Details(BaseModel):
    # only meaningful for postings copied from a job portal
    telecommuting: bool = False
    has_company_logo: bool = False
    has_questions: bool = False
    employment_type: str = "unknown"
    required_experience: str = "unknown"
    required_education: str = "unknown"
    industry: str = "unknown"
    function: str = "unknown"


class Posting(BaseModel):
    text: str
    details: Optional[Details] = None


def readable(name):
    # "required_experience_unknown" -> "required experience: unknown"
    for col in CAT_COLS:
        if name.startswith(col + "_"):
            return f"{col.replace('_', ' ')}: {name[len(col) + 1:]}"
    if name in BIN_COLS:
        return name.replace("_", " ")
    return name


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/options")
def options():
    # dropdown values come from the fitted encoder, so they always match the model
    encoder = models["full"][0].named_steps["features"].named_transformers_["cat"]
    result = {}
    for col, cats in zip(CAT_COLS, encoder.categories_):
        values = sorted(str(c) for c in cats if str(c) != "unknown")
        result[col] = ["unknown"] + values
    return result


@app.post("/predict")
def predict(posting: Posting):
    text = posting.text.strip()

    # structured details select the "full" pipeline, otherwise the text-only one
    mode = "full" if posting.details else "text_only"
    pipe, meta = models[mode]

    row = {"clean": clean_text(text)}
    if mode == "full":
        d = posting.details
        row.update({c: getattr(d, c) for c in CAT_COLS})
        row.update({b: int(getattr(d, b)) for b in BIN_COLS})
    row = pd.DataFrame([row])

    score = float(pipe.predict_proba(row)[0, 1])
    flagged = score >= meta["threshold"]
    terms = explain(pipe, row, top_n=8)

    warnings = []
    if len(text.split()) < 40:
        warnings.append("The text is very short, so the score is less reliable.")

    return {
        "flagged": flagged,
        "label": "Looks suspicious" if flagged else "No strong red flags",
        "risk_score": round(score, 3),
        "threshold": round(meta["threshold"], 3),
        "model": mode,
        "suspicious_terms": [{"term": readable(t), "weight": w} for t, w in terms["suspicious"]],
        "reassuring_terms": [{"term": readable(t), "weight": w} for t, w in terms["reassuring"]],
        "warnings": warnings,
        "disclaimer": ("Decision-support only. The model was trained on job postings from 2012 to 2014 "
                       "and has not been evaluated on Pakistani postings. The risk score is not a probability."),
    }