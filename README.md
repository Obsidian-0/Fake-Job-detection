# FakeJob Detector

Web application built following the Figma Make design (`Job Fraud Detector.make`) to analyze job advertisements and predict whether they appear genuine or potentially fraudulent.

## Features

- **Home Page** — Overview, example detection preview, clear purpose statement, 3-step detection flow, and call to action.
- **Detection Page** — Paste any job advertisement, character count, Clear, **Try Sample Job** (toggles genuine and suspicious samples), and Analyze Job action.
- **Analysis Process** — Animated loading state while analyzing the text.
- **Result Page** — Dynamic verdict (`GENUINE` / `FRAUDULENT`), fraud probability bar, matched risk or trust signals, explanation, and protective next steps.
- **About Project** — Project objective, EMSCAD dataset stats (17,880 total / 866 fraudulent), 5-step ML workflow, ML models list, and tech stack.
- **Accessibility Settings** — Persistent text size (`85%`–`125%`), dark mode, high contrast, readable font, and browser read-aloud (`speechSynthesis`).
- **ML Backend + Fallback** — Includes a FastAPI + scikit-learn (`TF-IDF + Logistic Regression`) backend in `backend/`. If the backend is not running, the frontend automatically falls back to a local weighted heuristic analyzer so the app works immediately.

## Quick Start (Frontend)

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

## Optional FastAPI ML Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

To train the model on the full EMSCAD dataset (`fake_job_postings.csv`):

```bash
cd backend
python train.py --data path/to/fake_job_postings.csv
```
