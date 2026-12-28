# CloudWise

## 1. Project Overview
- **Project name:** CloudWise
- **Student name:** Aparna Tiwari
- **University roll number:** `2500320100267`
- **Problem chosen:** Problem 2 — CloudWise (Fundamental Cloud Computing, 25VA302)
- **Summary:** Recommends cloud models, compares simulated costs, and simulates 24-hour elastic scaling for startups.

> All costs shown in CloudWise are **simulated** using the fictional ABES Cloud rate card. Nothing is really charged.

---

## 2. System Parameters

All parameters, rates, and validation limits live in a single file: **[`config/cloud.ts`](config/cloud.ts)**. No magic numbers appear in calculation functions or UI components.

| Parameter | Value |
|---|---|
| Target utilisation | `70%` per instance (`0.7`) |
| Minimum instances | `1`, at every hour |
| Scale-up delay | `1 hour` (new instance serves traffic from the next hour) |
| Month duration | `30 days` (`720 hours`) |
| IaaS VM Small (2 vCPU, 4 GB) | ₹4/hour · `100 req/s` |
| IaaS VM Medium (4 vCPU, 8 GB) | ₹8/hour · `200 req/s` |
| IaaS VM Large (8 vCPU, 16 GB) | ₹16/hour · `400 req/s` |
| Reserved IaaS (any size) | `40%` off on-demand rate, charged for all `720 hours` |
| PaaS app instance | ₹6/hour · `150 req/s` · scales up max `1` instance/hour |
| SaaS subscription | ₹150/user/month · unlimited capacity |
| On-premise server (= VM Large) | ₹2,40,000 one-time spread over `36 months` + ₹3,000/month upkeep · `400 req/s` |
| Storage | ₹2 per GB-month |
| Data transfer out | ₹5 per GB |
| Shared costs flag | `includeSharedCosts: true` (adds storage & transfer to all 5 options) |
| Hybrid deployment threshold | Peak RPS ≥ `2×` average RPS (when data stays on campus) |

Formula: `required(h) = max(1, ceil(rps(h) / (capacity × 0.70)))`.

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](public/architecture.png)

```mermaid
flowchart LR
  User["User Browser (Desktop / Mobile 360px)"] -->|"HTTPS"| FE["Next.js App Router UI (Vercel Hobby)"]
  FE -->|"Pure TS calls (lib/)"| Calc["Calculator & Recommender (Shared Pure Functions)"]
  FE -->|"JSON over HTTPS"| API["Next.js Route Handlers (Vercel Serverless Functions)"]
  API -->|"Pure TS calls (lib/)"| Calc
  API -->|"Parameterized SQL (DATABASE_URL)"| DB["Neon Postgres Free Tier (scenarios table)"]
  GH["GitHub Public Repo"] -->|"Git Push Auto-Deploy"| FE
```

| Layer | Technology & Where It Runs | Service Model | Why |
|---|---|---|---|
| **Frontend (UI)** | Next.js App Router, Tailwind CSS, Recharts on **Vercel Hobby** | **PaaS** | Zero server setup, automatic HTTPS, global CDN, free Git-push deployments. |
| **Backend (API)** | Next.js Route Handlers (`/health`, `/api/estimate`, `/api/scenarios`) on **Vercel Serverless Functions** | **PaaS (Serverless)** | Stateless scale-to-zero execution; zero idle cost and no container maintenance. |
| **Database** | **Neon Postgres (Free Tier)** via `@neondatabase/serverless` & plain SQL (`schema.sql`) | **DBaaS / PaaS** | Serverless Postgres storing saved scenarios (`JSONB`) with no VM management and free scale-to-zero. |
| **Object Storage** | **Not needed** | — | Scenarios are small JSON documents stored cleanly in Postgres; no image/video uploads are required. |
| **Source Code & CI/CD** | **GitHub (Public Repo)** connected to Vercel | **SaaS** | Version control, commit history, and automatic deployment on push. |

The app is **stateless**: nothing important is stored in server memory or on local disk. Restarting or redeploying loses zero saved data.

---

## 4. Proof of Zero Cost

Every service used runs on a free tier with **zero cost**:

- **Vercel Hobby (Free):** Personal non-commercial projects (100 GB bandwidth, 100 GB-hours functions, 100,000 invocations/month). Pauses if over limit; never billed.
- **Neon Postgres (Free):** 1 GB storage, 100 compute-hours/month, no expiry. Scales to zero after 5 minutes idle.
- **GitHub (Free Public Repo):** Unlimited public repositories and commits.

**Confirmation:** No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.

---

## 5. Scaling to 800 Users

If all **800 students** open CloudWise at the same time:

1. **What happens:**
   - The calculator itself runs pure TypeScript calculations right in the browser, so dragging sliders and viewing charts adds **zero backend load**.
   - Saved scenario requests (`POST /api/scenarios`, `GET /scenario/[id]`, `/compare`) and `POST /api/estimate` hit Vercel Serverless Functions.
2. **What fails first:**
   - **Database cold start and connection surge on Neon Free:** Because Neon scales to zero after 5 minutes idle, the very first burst of students waits slightly longer for Postgres to wake up, and a sudden spike of simultaneous `SELECT`/`INSERT` calls could throttle the free compute unit.
   - Next, if every student repeatedly hits `POST /api/scenarios`, monthly free-tier function invocation or DB compute-hour quotas could be drained faster.
3. **How elasticity helps:**
   - **Stateless serverless functions** on Vercel automatically spin up parallel instances per request with no manual VM provisioning.
   - **HTTP-based Neon serverless driver** (`@neondatabase/serverless`) avoids exhausting classic long-lived TCP Postgres connections.
   - **CDN static caching** serves UI pages and assets directly from the edge, reducing origin load.

---

## 6. Setup and API

### Local Setup

```bash
git clone https://github.com/aparnatiwari144-lgtm/CLOUD-HACKHTHON-2026.git
cd CLOUD-HACKHTHON-2026
npm install
```

1. Create `.env.local` using the variable names from `.env.example`.
2. Run [`schema.sql`](schema.sql) once in your Neon SQL Editor to create the `scenarios` table.
3. Start the dev server:

```bash
npm run dev
```

Run tests and type checking:

```bash
npm test
npm run typecheck
npm run build
```

### Environment Variable Names (from `.env.example`)

| Variable | Purpose |
|---|---|
| `ROLL_NO` | University roll number returned by `GET /health` |
| `DATABASE_URL` | Neon Postgres connection string for saving and loading scenarios |
| `HF_API_TOKEN` | Optional (Bonus 4): free Hugging Face token for plain-English form auto-fill |
| `HF_MODEL` | Optional override for Hugging Face model name |
| `VERCEL_GIT_COMMIT_SHA` | Auto-injected by Vercel on deploy (sliced to 7 chars in `/health`) |

### API Endpoints

| Method & Path | Description |
|---|---|
| `GET /health` | Mandatory dynamic health check (`force-dynamic`). Returns `{ "roll_no", "problem": 2, "commit" }`. |
| `POST /api/estimate` | Validates a workload JSON body with `zod` and returns full cost breakdown, recommendation, and elasticity simulation. Returns `400` with helpful messages on invalid input. |
| `GET /api/scenarios` | Returns up to 50 recent saved scenarios (summary fields) for the `/compare` picker. |
| `POST /api/scenarios` | Validates workload + optional `title`, recomputes estimates server-side, generates a random 16-char URL-safe ID, saves to Neon, and returns `201` with `{ id, url, scenario }`. |
| `GET /api/scenarios/[id]` | Fetches a single saved scenario by ID (`400` invalid ID, `404` not found, `503` DB not configured). |
| `POST /api/parse-workload` | Optional Bonus 4: parses plain-English text into a validated workload JSON via free Hugging Face Inference API (`503` if `HF_API_TOKEN` is unset). |

#### Example `POST /api/estimate` Request

```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "users": 40,
    "rps": [20,20,20,20,20,20,60,120,250,400,450,400,300,350,420,380,300,220,160,120,80,50,30,20],
    "storageGb": 50,
    "dataTransferGb": 100,
    "needsOsControl": false,
    "dataMustStayOnCampus": false,
    "sharedCompliance": false
  }'
```

#### Sample `POST /api/estimate` Response (shortened)

```json
{
  "simulated": true,
  "currency": "INR",
  "workload": { "users": 40, "rps": ["...24 values..."], "storageGb": 50, "dataTransferGb": 100, "needsOsControl": false, "dataMustStayOnCampus": false, "sharedCompliance": false },
  "recommendation": {
    "service": { "model": "SaaS", "ruleId": "service-saas-cheaper", "ruleOrder": 2, "reason": "..." },
    "deployment": { "model": "Public", "ruleId": "deploy-public", "ruleOrder": 4, "reason": "..." }
  },
  "estimate": {
    "storageCost": 100,
    "transferCost": 500,
    "cheapestOnDemandIaas": { "vmId": "small", "compute": 7920, "total": 8520 },
    "cheapestReservedIaas": { "vmId": "small", "compute": 12096, "total": 12696 },
    "paas": { "compute": 8820, "total": 9420 },
    "saas": { "compute": 6000, "total": 6600 },
    "onPremise": { "servers": 2, "compute": 19333.33, "total": 19933.33 },
    "cheapestMixedPlan": { "vmId": "small", "reservedCount": 1, "compute": 6768, "total": 7368 }
  },
  "simulation": {
    "iaasCheapestVm": "small",
    "iaas": { "peakRequired": 7, "breachHours": [7, 8, 9, 10, 14], "wastePercent": 56.55, "moneySavedByScaling": 12240 },
    "paas": { "peakRequired": 5, "breachHours": [7, 8, 9, 10, 13] }
  }
}
```

---

## 7. Important Links

- **Live Demo:** `[YOUR VERCEL LIVE URL]`
- **Health Endpoint:** `[YOUR VERCEL LIVE URL]/health`
- **GitHub Repository:** https://github.com/aparnatiwari144-lgtm/CLOUD-HACKHTHON-2026
- **Demo Video (2–3 min):** `[YOUR UNLISTED YOUTUBE OR DRIVE LINK]`

---

## 8. Declaration

I declare that this project is my own individual work completed within the 48-hour hackathon window, and I can explain every file and make a live change during the viva.

- **AI tools used:** Antigravity (used for scaffolding, implementation guidance, unit test setup, README drafting, and architecture diagram generation). Every file, formula, and rule was reviewed and verified against the hackathon specification and reference test case.
