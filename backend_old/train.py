"""
Optional training script to train the TF-IDF + Logistic Regression model
on the full EMSCAD dataset (`fake_job_postings.csv`).

Usage:
    python train.py --data path/to/fake_job_postings.csv
"""

from __future__ import annotations

import argparse
import csv
from pathlib import Path

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

MODEL_PATH = Path(__file__).resolve().parent / "model.joblib"


def load_emscad(csv_path: Path) -> tuple[list[str], list[int]]:
    texts: list[str] = []
    labels: list[int] = []
    with csv_path.open("r", encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        for row in reader:
            combined = " ".join(
                filter(
                    None,
                    [
                        row.get("title", ""),
                        row.get("company_profile", ""),
                        row.get("description", ""),
                        row.get("requirements", ""),
                        row.get("benefits", ""),
                    ],
                )
            ).strip()
            if not combined:
                continue
            fraud_raw = (row.get("fraudulent") or "0").strip()
            texts.append(combined)
            labels.append(1 if fraud_raw == "1" else 0)
    return texts, labels


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, required=True, help="Path to fake_job_postings.csv")
    args = parser.parse_args()

    texts, labels = load_emscad(args.data)
    X_train, X_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.2, random_state=42, stratify=labels
    )

    pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(stop_words="english", max_features=15000, ngram_range=(1, 2))),
        ("clf", LogisticRegression(max_iter=1000, class_weight="balanced")),
    ])
    pipeline.fit(X_train, y_train)

    preds = pipeline.predict(X_test)
    print(classification_report(y_test, preds, target_names=["Genuine", "Fraudulent"]))

    joblib.dump(pipeline, MODEL_PATH)
    print(f"Saved model to {MODEL_PATH}")


if __name__ == "__main__":
    main()
