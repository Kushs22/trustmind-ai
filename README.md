# TrustMind AI

Private, non-diagnostic wellbeing check-ins for anyone who needs a careful place to talk. Replies are grounded in allow-listed UK guidance (NHS, Mind, Samaritans, CALM, Rethink) when the grounded path is used.

This repository is an **UWE MSc AI** dissertation product: a live check-in app plus a controlled comparison of a standalone LLM against the same model with RAG. Evaluation artefacts live under `research/`. The public site is a general-purpose tool, not a clinical service.

This is **not** a diagnosis, therapy, or crisis intervention service. If you or someone else is in immediate danger, call **999** or go to A&E. In the UK you can talk to Samaritans on **116 123**.

---

## Live product

| Surface | URL |
|---------|-----|
| Website | [https://trustmind-ai.vercel.app](https://trustmind-ai.vercel.app) |
| Check-in | [https://trustmind-ai.vercel.app/analyse](https://trustmind-ai.vercel.app/analyse) |
| Backend API | [https://trustmind-ai.onrender.com](https://trustmind-ai.onrender.com) |
| OpenAPI | [https://trustmind-ai.onrender.com/docs](https://trustmind-ai.onrender.com/docs) |
| Health | [https://trustmind-ai.onrender.com/health](https://trustmind-ai.onrender.com/health) |
| Source | [https://github.com/Kushs22/trustmind-ai](https://github.com/Kushs22/trustmind-ai) |

The browser talks to **same-origin** Next.js routes (`/api/v1/*`, `/health`, `/warmup`). Those routes proxy to the FastAPI service on Render.

If Render is paused or returns 5xx, Vercel still answers check-ins with a **local listening path**: a warm, first-person reply, rule-based crisis routing, and (on Grounded check) extracts from the same trusted UK pages. That path is for availability. It is **not** the frozen gpt-4.1 dual-arm evaluation.

Always-on LLM + hybrid RAG needs the Render API running with keys. A sleeping free instance delays the first request. True always-on needs a paid plan (`min_machines_running = 1` / Starter). Do not describe the API as always warm until that is in place.

---

## What it does

1. Someone shares how they feel (typed text; optional speech, image, or PDF). Anonymous is the default.
2. They can compare a **Quick check** (model only) with a **Grounded check** (allow-listed sources).
3. The API runs gpt-4.1 (or the configured provider). Grounded check uses **BM25 + FAISS + RRF**, then generates a non-diagnostic reflection.
4. The reply is a conversation: it acknowledges what was said, stays non-diagnostic, and only offers gentle next steps when the check-in actually needs them.
5. Crisis language is handled by rules, independent of RAG success: Samaritans **116 123**, NHS **111 option 2**, **999** / A&E. Get help now stays on every page.

A response can include:

- a non-diagnostic theme read (for example anxiety-related or low-mood indicators)
- calibrated confidence and uncertainty
- grounding status (standalone / limited / grounded)
- trust signals on the RAG path (model / evidence / retrieval)
- source and evidence cards on Grounded check
- crisis support links when safety language appears

Uploaded files are **user context only**. They are never written into the trusted RAG index.

---

## Research question

> To what extent does Retrieval-Augmented Generation (RAG) improve the **trustworthiness, reliability and explainability** of LLM-generated wellbeing assessments compared with a standalone LLM?

### Controlled evaluation (full synthetic test set, n=500, seed=42)

| Metric | LLM-only | LLM+RAG (BM25) | Δ (RAG − LLM) |
|--------|----------|----------------|---------------|
| Accuracy | **0.860** | **0.832** | **−0.028** |
| Macro-F1 | **0.863** | **0.835** | **−0.028** |
| Precision (macro) | 0.883 | 0.853 | −0.030 |
| Recall (macro) | 0.860 | 0.832 | −0.028 |

**Corpus:** `datasets/synthetic_wellbeing/` v2 (2,500 posts; eval on **all 500 test** rows).  
Earlier n=100 pilot: LLM 0.840 / RAG 0.830 (archived under `research/results/archive_n100_v2/`).  
**Interpretation:** larger n stabilises estimates; RAG does **not** improve theme-label accuracy. Trust and explainability improve because answers can show allow-listed sources.  
Write-up: [`research/results/rq_answer_summary.md`](research/results/rq_answer_summary.md).

---

## Architecture

```
Browser (Next.js · Vercel)     https://trustmind-ai.vercel.app
    │  optional speech / image / PDF → user confirms text
    ▼
Same-origin POST /api/v1/analyse
    │
    ├─ Render FastAPI available
    │     ├─ pipeline_mode=llm  →  model only (Quick check)
    │     └─ pipeline_mode=rag  →  BM25 + FAISS → RRF → grounded generation
    │
    └─ Render paused / 5xx
          └─ Vercel listening path (conversation + crisis rules + local UK extracts)
    │
    ▼
Crisis support links if safety language is present
```

| Layer | Stack |
|-------|--------|
| Frontend | Next.js, React, TypeScript, Tailwind · **Vercel** |
| Backend | FastAPI, Uvicorn, SQLAlchemy · **Render** |
| LLM | OpenAI **gpt-4.1** (optional Groq / Gemini in `auto`) |
| Embeddings | **text-embedding-3-small** |
| Sparse retrieval | **BM25** (`rank_bm25`) |
| Dense retrieval | **FAISS** `IndexFlatIP` |
| Fusion | Reciprocal Rank Fusion (**k=60**) |
| Speech | Web Speech API / Whisper |
| Vision / PDF | GPT vision extract / pypdf |

API keys stay on the **server**. The browser never calls OpenAI.

---

## Repository map

```
trustmind-ai/
├── frontend/                      # Next.js app (Vercel)
├── backend/                       # FastAPI app (Render, rootDir=backend)
├── rag/                           # Hybrid retriever + RAG inference
├── knowledge_base/                # Allow-listed sources, chunks, indexes
├── research/                      # Experiments, metrics, figures, scripts
├── scripts/                       # Collect / chunk / embed / index builders
├── datasets/synthetic_wellbeing/  # Ethical eval CSVs
└── docs/ops/                      # Security and backups
```

---

## Quick start (local)

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # set OPENAI_API_KEY, CORS_ORIGINS, SECRET_KEY
uvicorn app.main:app --reload --port 8000
```

Docs: http://127.0.0.1:8000/docs · Health: http://127.0.0.1:8000/health

### Frontend

```bash
cd frontend
npm install
# frontend/.env.local: NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
npm run dev
```

Open http://localhost:3000/analyse

### Rebuild RAG indexes (optional)

```bash
pip install -r requirements-rag.txt
export OPENAI_API_KEY=...
python scripts/chunk_documents.py --force
python scripts/generate_embeddings.py
python scripts/build_faiss.py
python scripts/build_bm25.py
```

Production indexes are committed under `knowledge_base/indexes/` so Render can run RAG without a rebuild.

---

## LLM vs LLM+RAG (product)

| | **Quick check (LLM)** | **Grounded check (LLM+RAG)** |
|--|------------------------|------------------------------|
| Retrieval | None | Hybrid BM25 + FAISS + RRF |
| Grounding label | Standalone model response | Grounded / Limited / … |
| Evidence and retrieval bars | Not applicable | 0–100 scores |
| Source / evidence cards | Hidden | Shown from the allow-list |
| Confidence | Self-report + consistency + input clarity | Plus retrieval similarity / agreement / coverage |

Per-request switch on the check-in page (`pipeline_mode`: `llm` \| `rag` \| `auto`).  
Server default for `auto`: `USE_RAG` in `backend/.env` / Render.

---

## Trust, safety, ethics

| Control | Behaviour |
|---------|-----------|
| Non-diagnostic UI | Display names such as “Anxiety-related indicators” |
| Abstention | If calibrated confidence is below the threshold (default 0.75) → no forced label |
| Grounding thresholds | Retrieval quality ≥ 55 and evidence ≥ 50 → fully grounded |
| Curated knowledge base | No open web crawl; `knowledge_base/sources/approved_sources.csv` |
| Uploads | Never enter FAISS/BM25; private mode is the default |
| Crisis support | Rule-based; independent of confidence or RAG success |
| Evaluation data | Synthetic wellbeing CSVs (`datasets/synthetic_wellbeing/`) — SWMH-compatible labels, no scraped Reddit posts |

---

## Multimodal input

Typed text, speech, images, and PDFs are reduced to confirmed text, then the same analyse pipelines run.

| Modality | Path |
|----------|------|
| Speech | Web Speech API or `POST /api/v1/transcribe` (Whisper) |
| Image | `POST /api/v1/process-image` (EXIF strip + vision extract) |
| PDF | `POST /api/v1/process-pdf` (pypdf; encrypted files rejected) |

See `backend/.env.example` for limits and privacy flags.

---

## Evaluation scripts and artefacts

```bash
python research/run_rag_vs_llm_eval.py
python research/run_rag_vs_llm_via_local_api.py
```

| Artefact | Description |
|----------|-------------|
| `research/results/llm_baseline_metrics.json` | Notebook Arm A (temp=0.0) |
| `research/results/llm_proxy_metrics.json` | Fair LLM arm |
| `research/results/rag_metrics.json` | Fair RAG arm |
| `research/results/llm_vs_rag_comparison.csv` | Side-by-side deltas |
| `research/results/rq_answer_summary.md` | RQ and ethics |
| `research/figures/*_confusion_matrix.png` | Plots |

Row-level `*_predictions.csv` files are gitignored. Regenerate them locally if needed.

---

## Backend tests

```bash
cd backend
python -m unittest tests.test_multimodal_input tests.test_trust_explainability tests.test_check_in_persistence -v
```

---

## Environment

| Variable | Role |
|----------|------|
| `OPENAI_API_KEY` | Required for LLM, embeddings, and multimodal |
| `OPENAI_MODEL` | Default `gpt-4.1` |
| `GROQ_API_KEY` / `GROQ_MODEL` | Optional faster provider in `auto` |
| `USE_RAG` | Default for `pipeline_mode=auto` |
| `RAG_TOP_K` | Passages in the RAG prompt (default 5) |
| `ENABLE_ABSTENTION` / `CONFIDENCE_THRESHOLD` | Fail-soft labelling |
| `ENABLE_CONFIDENCE_CALIBRATION` / `CONSISTENCY_RUNS` | Multi-run calibration |
| `CORS_ORIGINS` | Explicit allow-list (include `https://trustmind-ai.vercel.app`); never `*` in production |
| `FRONTEND_URL` | Optional extra origin merged into CORS |
| `SECRET_KEY` | JWT secret (≥32 characters); required on Render |
| `DATABASE_URL` | Postgres on Render (required for saved history). SQLite is local-dev only |
| `BACKEND_URL` | Server-side proxy target on Vercel (defaults to the Render API) |

See `backend/.env.example`, `backend/render.yaml`, `frontend/.env.local.example`, and [`docs/ops/SECURITY.md`](docs/ops/SECURITY.md).

---

## Deploy

| Target | Notes |
|--------|--------|
| **Frontend → Vercel** | Root directory `frontend/`. Build script is `npm run vercel-build`. Same-origin proxy; do not set a browser API URL unless you intend the client to call Render directly. |
| **Backend → Render** | `rootDir: backend`. `PYTHONPATH` must include the monorepo root for `rag/` (see `backend/render.yaml`). Set secrets in the dashboard. |
| **Database → Render Postgres** | Set `DATABASE_URL` on the API service. Login history cannot persist across redeploys without it. Startup runs `create_all`. Backups: [`docs/ops/BACKUPS.md`](docs/ops/BACKUPS.md). |

**History:** while signed in, Analyse can save a check-in. The dashboard loads `GET /api/v1/check-ins` with the Bearer token from `localStorage`. Anonymous and private (save off) never write cross-device history.

---

## Known limitations

- A free Render instance can sleep; the Vercel listening path still answers, but it is not the dissertation gpt-4.1 dual-arm.
- Free / starter Postgres may lack automated backups — [`docs/ops/BACKUPS.md`](docs/ops/BACKUPS.md).
- Evaluation labels are **theme proxies** on a synthetic corpus, not clinical diagnoses.
- Domain shift: informal synthetic posts versus NHS-style knowledge-base prose.
- Source-agreement and “why retrieved” text use heuristics, not clinician review.
- Consistency runs increase latency and cost.
- Upload antivirus is not in the MVP.

---

## Academic context

- **Product and experiments:** TrustMind AI — UWE MSc AI group dissertation.
- **Evaluation dataset:** TrustMind Synthetic Wellbeing v2 (SWMH-compatible schema) — `datasets/synthetic_wellbeing/` (seed 42; N=2500).
- **Historical motivation (not used as data):** Ji et al. (2021) SWMH — [https://doi.org/10.1007/s00521-021-06208-y](https://doi.org/10.1007/s00521-021-06208-y)

---

## License

Academic demonstration. Not a medical device. Do not use it for emergency decision-making. If you or someone else is in crisis, contact local emergency services or Samaritans (UK) on **116 123**.
