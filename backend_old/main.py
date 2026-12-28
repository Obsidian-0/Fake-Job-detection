"""
FakeJob Detector — FastAPI ML Backend
Uses a TF-IDF + Logistic Regression pipeline.
If backend/model.joblib exists (trained via train.py on EMSCAD), it loads that model.
Otherwise, it trains a lightweight starter model in memory so the API works immediately.
"""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import Literal

import joblib
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model.joblib"

STARTER_SAMPLES: list[tuple[str, int]] = [
    # Genuine (0)
    ("Software Engineer Intern. Computer Science student to join our engineering team for a paid internship. Work with a mentor, write tests, and participate in code reviews. Requirements: JavaScript and Git. Apply through our official careers page. Shortlisted candidates will be contacted by HR for an interview.", 0),
    ("Frontend Developer full-time hybrid role. Build accessible React applications with our product and design teams. Qualifications: 2 years experience with TypeScript, CSS, and REST APIs. Benefits include health insurance and paid annual leave. Apply via our company portal.", 0),
    ("Data Analyst. Responsibilities include SQL reporting, dashboard maintenance, and collaborating with stakeholders. Bachelor's degree in Statistics or related field required. Interview process includes technical assessment and hiring manager call.", 0),
    ("Marketing Coordinator. Plan social media campaigns, coordinate events, and track analytics. Good communication skills and bachelor's degree preferred. Full-time position with competitive salary range and benefits. Apply on our official website.", 0),
    ("Customer Support Specialist. Respond to customer tickets, troubleshoot software issues, and document solutions for the knowledge base. Paid training provided. Screening call followed by team interview.", 0),
    ("QA Engineer. Design automated test suites using Playwright and Python. Collaborate with developers during sprint reviews. Requires knowledge of CI/CD and bug tracking tools. Official HR team will reach out to shortlisted applicants.", 0),
    # Fraudulent (1)
    ("URGENT HIRING Work From Home! Earn easy income of $500 daily with no experience required. Limited positions available! Pay a small registration fee today to confirm your job. No interview needed. Contact us immediately on WhatsApp and send your bank details.", 1),
    ("Make money fast doing simple typing job from home! Guaranteed weekly income of $2000. No skills or interview required. Send processing fee via wire transfer or crypto to receive your starter kit.", 1),
    ("Immediate selection! Data entry clerk urgently needed. Anyone can apply. Pay a refundable security deposit to activate your employee account. DM us on Telegram or email our gmail.com address with your passport and bank account.", 1),
    ("Part-time work from home! Earn $300 per day liking videos and completing easy tasks. No experience needed. Send a copy of your CNIC and national ID to HR on WhatsApp today. Hurry, act now!", 1),
    ("Hired immediately! Mystery shopper needed. We will send you a check to purchase gift cards and wire the balance. Earn easy money in your spare time. No interview required. Reply with your bank details.", 1),
    ("Executive Assistant remote. Urgent hiring, $4000 monthly guaranteed. No experience required. Must pay upfront fee for background check and laptop shipping via gift card or western union. Contact via yahoo.com.", 1),
]

FRAUD_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("Registration Fee", re.compile(r"\b(registration fee|processing fee|security deposit|upfront fee|pay.*fee|small fee)\b", re.I)),
    ("Bank / Payment Details", re.compile(r"\b(bank details|bank account|credit card|wire transfer|western union|crypto|gift card)\b", re.I)),
    ("No Interview", re.compile(r"\b(no interview|without interview|instant hiring|immediate selection|hired immediately)\b", re.I)),
    ("Easy Income Claim", re.compile(r"\b(easy income|easy money|earn \$\d+|guaranteed income|\$\d+\s*(daily|per day|weekly)|make money fast)\b", re.I)),
    ("Urgent Hiring", re.compile(r"\b(urgent hiring|urgently needed|limited positions|act now|apply immediately|hurry)\b", re.I)),
    ("Informal Contact", re.compile(r"\b(whatsapp|telegram|text us on|dm us|gmail\.com|yahoo\.com|hotmail\.com)\b", re.I)),
    ("No Experience Required", re.compile(r"\b(no experience required|no experience needed|no skills needed|anyone can apply)\b", re.I)),
    ("Identity Document Request", re.compile(r"\b(send.*passport|cnic|ssn|social security|national id|copy of id)\b", re.I)),
]

GENUINE_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("Specific Requirements", re.compile(r"\b(requirements|qualifications|experience with|bachelor|degree|computer science|skills)\b", re.I)),
    ("Interview Process", re.compile(r"\b(interview|shortlisted|hr team|hiring manager|technical assessment|screening)\b", re.I)),
    ("Official Careers Page", re.compile(r"\b(careers page|official website|apply through|company portal)\b", re.I)),
    ("Clear Responsibilities", re.compile(r"\b(responsibilities|you will work|mentor|code reviews|collaborate|write tests)\b", re.I)),
    ("Benefits / Compensation", re.compile(r"\b(health insurance|paid internship|paid leave|salary range|benefits|annual leave)\b", re.I)),
]


def load_or_train_model() -> tuple[Pipeline, str]:
    if MODEL_PATH.exists():
        return joblib.load(MODEL_PATH), "TF-IDF + Logistic Regression (model.joblib)"

    texts = [t for t, _ in STARTER_SAMPLES]
    labels = [y for _, y in STARTER_SAMPLES]
    pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(stop_words="english", ngram_range=(1, 2))),
        ("clf", LogisticRegression(max_iter=1000, class_weight="balanced")),
    ])
    pipeline.fit(texts, labels)
    return pipeline, "TF-IDF + Logistic Regression (Starter Model)"


model, MODEL_NAME = load_or_train_model()

app = FastAPI(title="FakeJob Detector API", version="1.0.0")

allowed_origins = os.getenv("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class JobRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=25000)


class JobResponse(BaseModel):
    prediction: Literal["genuine", "fraudulent"]
    fraud_probability: int
    explanation: str
    keywords: list[str]
    model_used: str


@app.get("/api/health")
def health():
    return {"status": "ok", "model": MODEL_NAME}


@app.post("/api/analyze", response_model=JobResponse)
def analyze(payload: JobRequest):
    text = payload.text.strip()
    prob_fraud = float(model.predict_proba([text])[0][1])

    fraud_hits = [label for label, pat in FRAUD_PATTERNS if pat.search(text)]
    genuine_hits = [label for label, pat in GENUINE_PATTERNS if pat.search(text)]

    # Combine ML probability gently with explicit high-risk keyword checks for short texts
    pct = round(prob_fraud * 100)
    if len(fraud_hits) >= 2:
        pct = max(pct, 72)
    elif len(genuine_hits) >= 2 and not fraud_hits:
        pct = min(pct, 28)

    pct = max(1, min(99, pct))
    is_fake = pct >= 50

    if is_fake:
        explanation = (
            f"The ML classifier flagged this posting with {pct}% fraud probability. "
            + (
                f"Detected risk signals: {', '.join(fraud_hits[:4])}."
                if fraud_hits
                else "The phrasing closely resembles fraudulent recruitment advertisements."
            )
        )
        keywords = fraud_hits if fraud_hits else ["Suspicious Language Pattern"]
    else:
        explanation = (
            f"The ML classifier rated this posting as low risk ({pct}% fraud probability). "
            + (
                f"Positive hiring signals found: {', '.join(genuine_hits[:4])}."
                if genuine_hits
                else "No major payment, urgency, or informal contact red flags were found."
            )
        )
        keywords = genuine_hits if genuine_hits else ["No Fee Requests", "Professional Tone"]

    return JobResponse(
        prediction="fraudulent" if is_fake else "genuine",
        fraud_probability=pct,
        explanation=explanation,
        keywords=keywords,
        model_used=MODEL_NAME,
    )
