# ChronoDose Guard

Educational discharge reconciliation prototype for synthetic data only. Never use this output to start, stop, change or schedule treatment. Every entry needs clinician verification. The graph is deliberately incomplete and the severity labels are illustrative. No result establishes safety.

## Run locally

Install Python 3.12 and Node.js 24. Open a terminal in the extracted project folder.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pytest -q
python -m uvicorn backend.main:app --reload
```

In Windows PowerShell replace the activation line with `.\.venv\Scripts\Activate.ps1`. In a second terminal at the project root run

```sh
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173 and http://127.0.0.1:8000/docs. Installation uses package registries. The default audit runs offline after installation. No model weights or drug datasets are downloaded.

## Walkthrough

Select the repeated ingredient case. Expand the graph card to compare the two labels and quotes. Only the unflagged entry appears in the four-period draft. Edit a document to clear stale results, then run the audit again.

GET /sample-cases returns three examples. POST /analyze and POST /export-plan?format=csv accept the same JSON body. Use format=json for the full report. Exports recompute the audit, so Gemini priority may vary.

```json
{"documents":["Dolo 500 mg oral morning","Tylenol 500 mg oral night"]}
```

Use 1–6 documents of up to 8,000 characters each and up to 60 mentions total. Enter one order per line. The timeline accepts a known single-word drug, positive strength in mg, mcg or g, oral or PO, optional daily or once daily, and morning, afternoon, evening or night. This demo interprets one explicit period as daily. Other formats may yield partial extraction. Unknown or ambiguous lines suppress the entire timeline. Flagged pairs always remain outside the draft. Correct synthetic inputs and rerun to demonstrate reconciliation.

## GraphRAG

```mermaid
flowchart TD
    A[Source documents] --> B[Local redaction and rule-based NLP]
    B --> C[NetworkX brand and ingredient graph]
    C --> D[Duplicate and interaction rules]
    D --> E[BM25 ranking with graph evidence]
    E --> F[Ranked conflicts and local evidence]
    E --> G[Optional Gemini review priority]
    B --> H[Explicit periods only]
    D --> H
    F --> I[Validated report]
    G --> I
    H --> I
    I --> J[React dashboard and exports]
```

The synthetic graph simplifies brands to single ingredients. The same active ingredient triggers a duplicate check. Six explicit pairs illustrate interaction and timing checks, including one contraindication node. Timing checks flag possible conflicts even when periods differ. The graph omits formulation variants, dose limits, conditions, lab results, allergies and most interactions. Unstructured text, negation and medication history may cause false positives or missed findings. Quotes are verbatim for clean lines and masked where redaction matches.

## Optional Gemini

Copy .env.example to .env at the project root, set GEMINI_API_KEY and choose a model available to your account. Restart FastAPI. Only fixed guideline options for the highest severity are sent to Google. The model chooses a review priority by index. It cannot edit the findings or schedule. Missing credentials, failures and invalid choices fall back to local review.

Regex masking is best effort. Unlabelled identifiers may remain in local quotes or exports. The API has no authentication, tenant isolation or production safeguards. Keep it on localhost and never enter real records.

## Publish from the extracted folder

With Git and GitHub CLI installed, sign in as Deekshitha-Warrior. Verify the account before creating a new private repository.

```sh
gh auth login
gh auth status
git init -b main
git add .
git commit -m "Build ChronoDose Guard discharge review prototype"
gh repo create Deekshitha-Warrior/chronodose-guard --private --source=. --remote=origin --push
```
