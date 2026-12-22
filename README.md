# Haryana Sahayak

Hindi/Haryanvi/English citizen assistant for Haryana land records, ration cards and welfare schemes. This repository migrates the supplied FastAPI + single HTML prototype to a React + Express application while retaining its RAG safety design.

> **Data readiness warning:** `data/sources.js` lists candidate official Haryana/India government portal URLs, but human review of each exact URL, successful ingestion into Pinecone, and evaluation are still required before describing the assistant as providing verified live answers. Configure `CORPUS_CONFIGURED=true` only after ingestion and evaluation succeed.

## Stack
- Frontend: React 19, Vite, CSS, Lucide icons
- Backend: Node.js 22+, Express 5, Zod, Helmet, CORS, rate limiting
- RAG: Pinecone serverless index + Pinecone multilingual-e5-large inference embeddings
- LLM: Groq Chat Completions API
- Voice: browser Web Speech API (Chrome support varies by OS/browser)
- Interface and answers: Hindi, Haryanvi, or English, chosen by the user
- Deployment: Render static frontend + Render Express API (free preview tiers)

## Architecture

Browser (React) → Express `/api/ask` → PII masking → Groq query normalization → topic gate → Pinecone vector search (topic filter + score gate) → Groq grounded answer → citation number validation → response with source links.

The model does not decide eligibility. No eligibility endpoint is exposed in this migration because the supplied rules were only scaffolding and contained no verified rules.

## Prerequisites
- Node.js 22+ and npm
- Groq API key
- Pinecone API key and a serverless index named `haryana-sahayak`
- Official source URLs/PDFs reviewed by a human

## Local setup

```bash
cp .env.example .env
# Fill GROQ_API_KEY and PINECONE_API_KEY in .env
npm install
npm run dev
```

Frontend: http://localhost:5173 · API: http://localhost:8080/healthz

Set `FRONTEND_ORIGIN` to the exact frontend origin. For local dev, keep `http://localhost:5173`.

## Pinecone setup and ingestion

Create a Pinecone document index with a dense-vector schema field:
- Name: `haryana-sahayak`
- Field type: `dense_vector`
- Dimension: `1024`
- Metric: `cosine`

The field can have any name; the application detects the index's dense-vector field. It uses the Pinecone Documents API, so a legacy vector index is not interchangeable.

Add official source records to `data/sources.js`:

```yaml
sources:
  - title: "Official service page title"
    url: "https://example.gov.in/verified-page"
    topic: land_records # land_records | ration_card | schemes
    dept: "Responsible department"
    verified_on: "2026-12-21" # date a human checked this source
```

Only HTTPS `.gov.in` / `.nic.in` hosts are accepted by the ingestion script. Check each page manually: domain allowlisting alone does not prove that a page is current, authoritative or relevant. Do not invent fee, deadline, eligibility or document facts. Then run:

```bash
npm run ingest
```

The Pinecone Node SDK currently requires Node.js 22+. Pinecone Starter is free within its current usage allowances; the current published Starter limits include 2 GB storage, 2M write units and 1M read units/month. The index uses 1024-dimensional `multilingual-e5-large` embeddings. Confirm the model and dimension in your Pinecone account before creating the index. Re-ingestion replaces chunks for each source URL/path. Review extracted text and chunk quality for PDFs and dynamic government pages; the fetcher is not a browser and may not capture JavaScript-rendered content.

## Evaluation and tests

```bash
npm test
# With API keys, Pinecone corpus and the backend running:
npm run eval
```

The evaluation runner checks expected statuses, source domains where specified, and that listed PII test strings do not appear in responses. It is a smoke/evaluation harness, not a substitute for human answer-quality review.

Before public demo, create a labelled test set covering Hindi, Haryanvi, Hinglish, out-of-scope questions, prompt injection, PII, stale pages and questions whose answer is absent. Measure answer correctness, citation precision, refusal correctness, latency and source freshness. Tune `MIN_SCORE` from observed evaluation results; cosine scores are not universally calibrated.

## API

`GET /healthz` — process health only, not AI readiness.

`GET /api/status` — indicates whether keys are configured. `corpusConfigured` is a deployment flag, not proof of quality.

`POST /api/ask`

```json
{"query":"जमाबंदी की नकल ऑनलाइन कैसे निकालें?","language":"hi"}
```

`language` is required: `hi` (Hindi), `ha` (Haryanvi), or `en` (English). The frontend asks for a choice on first visit and remembers it on that browser.

Response statuses: `answered`, `clarify`, `refused`, or `error`. An `answered` response includes `citations` with title, URL and collection date.

## Deployment

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Migrate Haryana Sahayak to React and Express"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/haryana-sahayak.git
git push -u origin main
```

Check `git status` and ensure `.env` is not tracked. Never put API keys in frontend `VITE_*` variables or commit them.

### 2. Deploy backend and frontend to Render (both have free options)

The included `render.yaml` defines two services from the same GitHub repository: a free Node web service for Express and a free static site for React.

1. In Render, choose **New → Blueprint** and connect this repository. Render reads `render.yaml` and proposes both services.
2. For `haryana-sahayak-api`, add `GROQ_API_KEY` and `PINECONE_API_KEY`. Keep `PINECONE_INDEX=haryana-sahayak`; set `FRONTEND_ORIGIN` temporarily to the static site's Render URL after it is created.
3. For `haryana-sahayak-web`, set `VITE_API_URL` to the backend URL, e.g. `https://haryana-sahayak-api.onrender.com`.
4. Deploy the static site and API. If necessary, trigger a new static-site deploy after setting `VITE_API_URL`, because Vite embeds it at build time.
5. Set the backend `FRONTEND_ORIGIN` to the exact static-site URL (no trailing slash) and redeploy the backend.
6. Test `https://YOUR-API.onrender.com/healthz`, then open the static-site URL and test the chat.

Render offers free static sites and free web services, but explicitly says free instances are for preview/hobby use, not production. A free web service spins down after 15 minutes without inbound traffic; waking it can take about one minute. Its local filesystem is ephemeral. See [Render free service limitations](https://render.com/docs/free).

Alternative: deploy only the React frontend to Vercel and keep the Express backend on Render. Set Vercel's `VITE_API_URL` and Render's `FRONTEND_ORIGIN` as above. Note that Vercel's Hobby plan is for personal/non-commercial use under its terms; check the current plan terms if the deployment is being used for a company or commercial project.

### 3. GitHub automatic deployment

Once both services are connected to the repository, pushes to the configured branch trigger deployments. The included GitHub Actions workflow runs the Node tests and frontend build on pushes and pull requests.

### 4. Final verification

- `/healthz` returns `{ "ok": true }`.
- `/api/status` reports keys configured; only set `CORPUS_CONFIGURED=true` after ingestion/evaluation.
- Ask a known question whose answer exists in indexed official content and open every citation.
- Ask an unsupported question and confirm safe refusal.
- Try prompt injection and PII test inputs; ensure raw identifiers are not sent to the LLM/logged.
- Test mobile layout, microphone permissions, browser compatibility and cold start.
- Keep a demo note explaining that browser speech recognition may send audio to the browser vendor's speech service; do not promise fully local voice processing.

## Cost notes

Render free hosting and Pinecone Starter can cover a small demonstration within their quotas. Groq API usage is subject to Groq's current model availability and rate limits. Set provider spend limits/alerts where available and keep `TOP_K`, prompt size and rate limits conservative.

## Known limitations / production work
- Candidate source URLs in `data/sources.js` require human review, successful ingestion, and evaluation before marking the corpus ready.
- No Haryanvi-native speech model: browser Hindi speech recognition + LLM normalization only.
- Browser speech APIs are not uniformly supported.
- In-memory rate limiting is per instance; use a shared store for multi-instance production.
- Citation-number validation does not independently prove each sentence is entailed by its cited source; add claim-level verification and human evaluation.
- Government sites may block automated fetches or render content dynamically. Use official downloadable documents where possible and record retrieval dates.
- Add monitoring, alerting, cost controls, abuse protection, privacy policy and retention rules before production.
