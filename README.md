# InterviewMaster — AI Interview Preparation Platform

> A full-stack MERN + Google Gemini platform that turns a résumé and a job description into a complete interview strategy — match scoring, tailored questions, a study roadmap, an ATS-optimized LaTeX résumé, and a **live voice mock interview** that listens to you speak and grades your answers in real time.

<!-- Add these once deployed:
[![CI](https://github.com/<you>/GenAi_FSD/actions/workflows/ci.yml/badge.svg)](../../actions)
**[▶ Live Demo](https://your-app.vercel.app)**
-->

---

## Table of Contents

- [What it does](#what-it-does)
- [Architecture](#architecture)
- [Engineering highlights](#engineering-highlights)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Running with Docker](#running-with-docker)
- [Testing](#testing)
- [API reference](#api-reference)
- [Deployment](#deployment)
- [Project structure](#project-structure)

---

## What it does

| Feature | Description |
|---|---|
| **Interview strategy report** | Upload a résumé PDF + paste a job description → Gemini returns a 0–100 match score, technical & behavioral questions (each with the interviewer's *intent* and a model answer), severity-ranked skill gaps, and a day-by-day prep plan. |
| **Live voice mock interview** | The AI interviewer **speaks** questions aloud, **listens** to your spoken answer via the Web Speech API, and scores each response instantly with strengths, fixes, a model answer, and a likely follow-up. Ends with an overall performance report. |
| **ATS résumé generator** | Rewrites your résumé against the target job, renders it into a professional LaTeX template, and compiles it to PDF with Tectonic. |
| **Streaming generation** | Report generation streams over Server-Sent Events, so you watch real progress instead of a fake spinner. |

---

## Architecture

```mermaid
flowchart TB
    subgraph Client["🖥️ Frontend — React 19 + Vite"]
        UI[Dashboard & Report UI]
        VOICE["Voice Mock Interview<br/>Web Speech API — STT + TTS"]
        SSE[SSE stream reader]
    end

    subgraph API["⚙️ Backend — Express 5"]
        AUTH["Auth<br/>JWT · httpOnly cookies · bcrypt"]
        MW["Middleware<br/>Zod validation · rate limiting · error handler"]
        REPORT[Interview report controller]
        MOCK[Mock interview controller]
        PDFQ[PDF queue producer]
    end

    subgraph Worker["🔧 Worker process"]
        BULL[BullMQ consumer]
        TEX["Tectonic<br/>LaTeX → PDF"]
    end

    subgraph External["☁️ External services"]
        GEMINI["Google Gemini 2.5 Flash<br/>structured JSON output"]
        MONGO[(MongoDB)]
        REDIS[(Redis)]
    end

    UI --> MW
    VOICE --> MW
    SSE -. "text/event-stream" .- REPORT
    MW --> AUTH
    MW --> REPORT
    MW --> MOCK
    MW --> PDFQ

    REPORT -->|streaming| GEMINI
    MOCK -->|score answers| GEMINI
    AUTH --> MONGO
    REPORT --> MONGO
    MOCK --> MONGO

    PDFQ -->|enqueue job| REDIS
    REDIS -->|dequeue| BULL
    BULL --> GEMINI
    BULL --> TEX
    TEX -->|PDF buffer| REDIS
```

### Why the worker is a separate process

Tectonic compiles LaTeX through `execSync`, which **blocks the Node event loop** for the entire compile. In a single-threaded runtime that freezes every other in-flight request. Moving the compile onto a BullMQ worker keeps the API responsive under concurrent load.

Redis is **optional** — if `REDIS_URL` isn't set the app detects it and falls back to an inline compile, so local development needs no extra infrastructure.

---

## Engineering highlights

These are the parts worth reading if you're evaluating the codebase:

- **Streaming LLM responses over SSE** — [`interview.controller.js`](Backend/src/controllers/interview.controller.js) emits `stage` / `delta` / `done` events; the client reads them with `fetch` + `ReadableStream` (necessary because `EventSource` can't send a multipart POST body). Falls back to the standard request/response endpoint on any failure.
- **Non-blocking PDF pipeline** — [`pdf.queue.js`](Backend/src/services/pdf.queue.js) + [`worker.js`](Backend/worker.js), with graceful degradation when Redis is absent.
- **Structured LLM output** — Zod schemas are converted to JSON Schema and passed to Gemini's `responseSchema`, so the model returns validated, typed JSON rather than prose that needs regex parsing.
- **Ownership enforced on every resource** — every query is scoped to `req.user.id`. Cross-user access returns `404` (not `403`), so resource IDs can't be probed for existence. Covered by regression tests.
- **Answer-key isolation** — mock interview grading rubrics (`idealPoints`) are stripped from API responses while an interview is in progress, and only revealed after completion.
- **Security posture** — `httpOnly` + `secure` + `sameSite` cookies, bcrypt hashing, `select: false` on password fields, token blacklist with a **TTL index** (auto-expiring, so the collection can't grow unbounded), Zod validation at the edge, and per-route rate limits on the endpoints that cost money.

---

## Tech stack

**Frontend** — React 19, Vite, React Router 8, SCSS, Three.js, Axios, Web Speech API
**Backend** — Node.js, Express 5, MongoDB + Mongoose, JWT, bcrypt, Zod, Multer, BullMQ
**AI** — Google Gemini 2.5 Flash (`@google/genai`) with structured JSON output
**PDF** — Tectonic (LaTeX engine)
**Infra** — Docker, Docker Compose, GitHub Actions, Render Blueprint
**Testing** — Jest, Supertest, mongodb-memory-server

---

## Getting started

### Prerequisites

- Node.js 20+
- MongoDB (local or [Atlas](https://www.mongodb.com/atlas))
- A [Gemini API key](https://aistudio.google.com/apikey) (free tier available)
- *Optional:* [Tectonic](https://tectonic-typesetting.github.io/) for résumé PDFs — `brew install tectonic`
- *Optional:* Redis for the job queue

### Setup

```bash
git clone <your-repo-url> && cd GenAi_FSD
```

**Backend**

```bash
cd Backend && npm install && cp .env.example .env
```

Fill in `.env` (see below), then:

```bash
npm run dev
```

**Frontend** — in a second terminal:

```bash
cd Frontend && npm install && npm run dev
```

Open **http://localhost:5173**.

*Optional third terminal* — the PDF worker (only if `REDIS_URL` is set):

```bash
cd Backend && npm run worker
```

---

## Environment variables

### `Backend/.env`

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Long random string — generate with `openssl rand -hex 32` |
| `GOOGLE_GENAI_API_KEY` | ✅ | Gemini API key |
| `PORT` | — | Defaults to `3000` |
| `NODE_ENV` | — | `development` \| `production` \| `test` |
| `CLIENT_ORIGIN` | — | Allowed CORS origins, comma-separated. Defaults to `http://localhost:5173` |
| `REDIS_URL` | — | Enables the BullMQ queue. Omit to compile PDFs inline |
| `TECTONIC_BIN_DIR` | — | Only if `tectonic` isn't on the default `PATH` |

The app **fails fast at startup** with a clear message if a required variable is missing.

### `Frontend/.env`

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend origin, e.g. `https://your-api.onrender.com`. Leave unset for local development |

---

## Running with Docker

Brings up the API, worker, MongoDB, and Redis together — and installs Tectonic for you:

```bash
docker compose up --build
```

Create `Backend/.env` with your `GOOGLE_GENAI_API_KEY` first; Compose supplies `MONGO_URI` and `REDIS_URL`.

---

## Testing

```bash
cd Backend && npm test
```

**28 tests** run against a real in-memory MongoDB (no mocks for the database layer), covering:

- Registration & login, validation rules, duplicate handling
- Cookie security flags (`httpOnly`, `sameSite`)
- Resistance to user enumeration on login
- Token blacklisting on logout
- **IDOR regression tests** — cross-user access to reports, résumé PDFs, and mock sessions
- Answer-key leakage in the mock interview API
- LaTeX special-character escaping (including no double-escaping)

---

## API reference

All routes except register/login require an authenticated session cookie.

### Auth — `/api/auth`

| Method | Route | Description |
|---|---|---|
| `POST` | `/register` | Create an account |
| `POST` | `/login` | Log in |
| `GET` | `/logout` | Log out and blacklist the token |
| `GET` | `/get-me` | Current user |

### Interview — `/api/interview`

| Method | Route | Description |
|---|---|---|
| `POST` | `/stream` | Generate a report, streamed via SSE *(preferred)* |
| `POST` | `/` | Generate a report (single response) |
| `GET` | `/` | List your reports |
| `GET` | `/:interviewId` | Fetch one report |
| `POST` | `/resume/pdf/:id` | Queue an ATS résumé build → `{ jobId }` |
| `GET` | `/resume/job/:jobId` | Poll job status; returns the PDF once complete |
| `GET` | `/resume/pdf/:id` | Direct (inline) résumé compile |

### Mock interview — `/api/mock`

| Method | Route | Description |
|---|---|---|
| `POST` | `/start` | Start a session and generate questions |
| `POST` | `/:sessionId/answer` | Submit a spoken answer → instant scored feedback |
| `POST` | `/:sessionId/finish` | Finish and generate the overall report |
| `GET` | `/` | List your sessions |
| `GET` | `/:sessionId` | Fetch one session |

---

## Deployment

### Backend — Render Blueprint

[`render.yaml`](render.yaml) defines the API service. It has no worker/Redis by default — Render's background worker service type requires billing info on file, so PDF resumes compile inline in the API process instead of on a queue (see [Why the worker is a separate process](#why-the-worker-is-a-separate-process)). Add a `worker` + `redis` service back to `render.yaml` once your account supports it for non-blocking compiles under concurrent load.

1. Create a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster and copy the connection string.
2. Push this repo to GitHub.
3. In Render: **New → Blueprint** → select the repo.
4. Fill the secrets Render prompts for: `MONGO_URI`, `GOOGLE_GENAI_API_KEY`.
5. Set `CLIENT_ORIGIN` on the API to your frontend URL (below) once you have it.

`JWT_SECRET` is generated automatically.

### Frontend — Vercel

Vercel runs serverless functions and **cannot host this backend** — it needs a persistent process and the Tectonic binary. Deploy the API to Render (above), then import `Frontend/` into Vercel with **Root Directory** set to `Frontend`; [`vercel.json`](Frontend/vercel.json) sets the SPA rewrite. Add `VITE_API_URL` in the Vercel project settings, pointing at the Render API URL — then go back to Render and set `CLIENT_ORIGIN` to the Vercel URL.

> **Note:** the voice mock interview requires **HTTPS** — browsers block microphone access on plain HTTP. Both platforms provide TLS automatically.

---

## Project structure

```
GenAi_FSD/
├── Backend/
│   ├── server.js                 # API entrypoint
│   ├── worker.js                 # BullMQ worker (LaTeX compiles)
│   ├── Dockerfile                # Node + Tectonic image
│   ├── src/
│   │   ├── config/               # env validation, DB connection
│   │   ├── controllers/          # auth, interview, mock
│   │   ├── middlewares/          # auth, validation, rate limit, errors, uploads
│   │   ├── models/               # User, InterviewReport, MockSession, Blacklist
│   │   ├── routes/
│   │   ├── services/             # Gemini calls, LaTeX pipeline, PDF queue
│   │   ├── utils/                # asyncHandler, ApiError, cookie options
│   │   └── validators/           # Zod schemas
│   └── tests/                    # Jest + Supertest
├── Frontend/
│   └── src/
│       ├── app.routes.jsx
│       └── features/
│           ├── auth/             # login, register, protected routes
│           ├── interview/        # dashboard, report view, SSE client
│           └── mock/             # voice mock interview + useSpeech hook
├── docker-compose.yml            # API + worker + Mongo + Redis
├── render.yaml                   # Render Blueprint
└── .github/workflows/ci.yml      # tests, lint, build, Docker build
```

---

## Browser support

The voice mock interview uses the Web Speech API, best supported in **Chrome and Edge on desktop**. Elsewhere the feature degrades gracefully to typed answers, with an on-screen notice.
