<div align="center">

# 🎯 InterviewMaster

### **AI-Powered Interview Preparation & Live Voice Mock Interview Platform**

<p>
  <img src="https://img.shields.io/badge/Status-Live_in_Production-success?style=flat-square"/>
  <img src="https://img.shields.io/badge/Stack-Full--Stack-blue?style=flat-square"/>
  <img src="https://img.shields.io/badge/AI-Gemini_2.5_Flash-critical?style=flat-square"/>
  <img src="https://img.shields.io/badge/Tests-28_passing-brightgreen?style=flat-square"/>
  <img src="https://img.shields.io/badge/Voice-Web_Speech_API-purple?style=flat-square"/>
</p>

> **Upload your résumé. Paste the job. Walk into the interview ready.**

---

🔗 **Live Demo** · https://gen-ai-fsd.vercel.app
⚙️ **API** · https://interviewmaster-api-ikb4.onrender.com
📂 **Repository** · https://github.com/yugankfatehpuria4/GenAi_FSD

</div>

---

## ⚡ What is InterviewMaster?

InterviewMaster is a **full-stack AI platform** that solves one painful problem:

> **Preparing for an interview without knowing what they'll actually ask.**

It turns a résumé + a job description into a complete, personalized interview strategy — then lets you **practice out loud** with an AI interviewer that *speaks*, *listens*, and *grades you in real time*.

---

## 🚨 Why This Matters

Generic interview prep doesn't work. Candidates usually:

* ❌ Grind random LeetCode with no idea what *this* company asks
* ❌ Never find out which skills they're actually missing
* ❌ Practice silently — then freeze the moment they must speak
* ❌ Send the same résumé everywhere and get filtered out by ATS bots

👉 InterviewMaster replaces guesswork with a **targeted, data-driven prep loop**.

---

## 🌟 Core Features

### 📋 Interview Strategy Report

* **0–100 match score** between your profile and the job
* Technical & behavioral questions — each with the **interviewer's hidden intent** and a model answer
* **Severity-ranked skill gaps** (low / medium / high)
* A **day-by-day preparation roadmap**

---

### 🎙️ Live Voice Mock Interview

* AI interviewer **speaks** each question aloud
* **Listens** to your spoken answer via the Web Speech API
* Scores instantly → strengths, fixes, model answer, likely follow-up
* Ends with a full performance report you can revisit

---

### 📄 ATS Résumé Generator

* Rewrites your résumé **against the target job**
* Renders into a professional **LaTeX** template
* Compiles to a real PDF with **Tectonic**
* Never invents companies, dates, or degrees — only improves wording

---

### 📡 Real Streaming (not a fake spinner)

* Report generation streams over **Server-Sent Events**
* You watch actual backend stages: *reading résumé → matching → saving*
* Gracefully falls back to standard request/response on any failure

---

## 🧠 How It Works

```text
Upload résumé + job description
        ↓
Backend parses PDF → extracts text
        ↓
Gemini 2.5 Flash (structured JSON output)
        ↓
SSE streams live progress to the UI
        ↓
Report saved & scoped to your user
        ↓
Practice aloud → AI scores each answer
```

---

## 🏗️ Architecture

```mermaid
flowchart TB
    subgraph Client["🖥️ Frontend — React 19 + Vite"]
        UI[Dashboard & Report UI]
        VOICE["Voice Mock Interview<br/>Web Speech API — STT + TTS"]
        SSE[SSE stream reader]
    end

    subgraph API["⚙️ Backend — Express 5"]
        AUTH["Auth<br/>JWT · httpOnly cookies · bcrypt"]
        MW["Middleware<br/>Zod · rate limiting · error handler"]
        REPORT[Interview report controller]
        MOCK[Mock interview controller]
        PDFQ[PDF queue producer]
    end

    subgraph Worker["🔧 Worker process (optional)"]
        BULL[BullMQ consumer]
        TEX["Tectonic<br/>LaTeX → PDF"]
    end

    subgraph External["☁️ External services"]
        GEMINI["Google Gemini 2.5 Flash"]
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

    PDFQ -->|enqueue| REDIS
    REDIS -->|dequeue| BULL
    BULL --> GEMINI
    BULL --> TEX
```

### 🔧 Why the PDF worker is a separate process

Tectonic compiles LaTeX through `execSync`, which **blocks the Node event loop** for the entire compile. In a single-threaded runtime, that freezes *every* other in-flight request. Moving it onto a BullMQ worker keeps the API responsive under load.

> **Redis is optional by design.** Without `REDIS_URL`, the app detects it and falls back to an inline compile — so local dev needs zero extra infrastructure, and free-tier hosting still works.

---

## 🛡️ Security Highlights

| Protection | Implementation |
| --- | --- |
| **Session security** | `httpOnly` + `secure` + `sameSite` cookies — XSS can't read the token |
| **Password storage** | bcrypt hashing, `select: false` so hashes never leak in queries |
| **Logout** | Token blacklist with a **TTL index** — auto-expires, can't grow unbounded |
| **IDOR prevention** | Every query scoped to `req.user.id`; cross-user access returns **404**, not 403, so IDs can't be probed |
| **Answer-key isolation** | Mock grading rubrics stripped from responses *during* the interview |
| **Input validation** | Zod schemas at the edge, on every route |
| **Abuse control** | Per-route rate limits on the endpoints that cost money |

---

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router 8, SCSS, Three.js |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB |
| AI | Google Gemini 2.5 Flash (`@google/genai`) |
| Voice | Web Speech API (STT + TTS) |
| Queue | BullMQ + Redis *(optional)* |
| PDF | Tectonic (LaTeX engine) |
| Testing | Jest, Supertest, mongodb-memory-server |
| Infra | Docker, Docker Compose, GitHub Actions, Render, Vercel |

---

## 🤖 Structured AI Output

Rather than parsing prose with fragile regex, **Zod schemas are converted to JSON Schema** and passed to Gemini's `responseSchema`. The model returns validated, typed JSON every time.

```js
const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
        responseMimeType: "application/json",
        responseSchema: interviewReportSchema.toJSONSchema(),
    }
});
```

---

## 🧪 Testing

```bash
cd Backend && npm test
```

**28 tests** run against a real in-memory MongoDB (no database mocks), covering:

* ✅ Registration & login, validation rules, duplicate handling
* ✅ Cookie security flags (`httpOnly`, `sameSite`)
* ✅ Resistance to user enumeration on login
* ✅ Token blacklisting on logout
* ✅ **IDOR regression tests** — cross-user access to reports, PDFs, mock sessions
* ✅ Answer-key leakage in the mock interview API
* ✅ LaTeX special-character escaping (including no double-escaping)

---

## 📸 Screenshots

> Replace these with real captures from your deployment.

| Dashboard | Strategy Report | Voice Mock |
| --- | --- | --- |
| ![](Frontend/public/screenshot-dashboard.png) | ![](Frontend/public/screenshot-report.png) | ![](Frontend/public/screenshot-mock.png) |

---

## 🚀 Getting Started

### 🔧 Requirements

* Node.js **v20+**
* MongoDB (local or [Atlas](https://www.mongodb.com/atlas))
* A [Gemini API key](https://aistudio.google.com/apikey) — free tier works
* *Optional:* [Tectonic](https://tectonic-typesetting.github.io/) for résumé PDFs → `brew install tectonic`
* *Optional:* Redis for the job queue

---

### ⚙️ Setup

```bash
git clone https://github.com/yugankfatehpuria4/GenAi_FSD.git
cd GenAi_FSD
```

---

### ▶️ Backend

```bash
cd Backend
npm install
cp .env.example .env    # then fill in your values
npm run dev
```

---

### 🌐 Frontend

```bash
cd Frontend
npm install
npm run dev
```

Open → `http://localhost:5173`

---

### 🔧 PDF Worker *(optional — only if `REDIS_URL` is set)*

```bash
cd Backend && npm run worker
```

---

### 🐳 Or run everything with Docker

```bash
docker compose up --build
```

Brings up the API, worker, MongoDB, and Redis — and installs Tectonic for you.

---

## 🔐 Environment Variables

### `Backend/.env`

| Variable | Required | Description |
| --- | :---: | --- |
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Long random string — `openssl rand -hex 32` |
| `GOOGLE_GENAI_API_KEY` | ✅ | Gemini API key |
| `PORT` | — | Defaults to `3000` |
| `NODE_ENV` | — | `development` \| `production` \| `test` |
| `CLIENT_ORIGIN` | — | Allowed CORS origins, comma-separated |
| `REDIS_URL` | — | Enables the queue. Omit to compile PDFs inline |
| `TECTONIC_BIN_DIR` | — | Only if `tectonic` isn't on the default `PATH` |

> The app **fails fast at startup** with a clear message if a required variable is missing.

### `Frontend/.env`

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Backend origin, e.g. `https://your-api.onrender.com`. Leave unset for local dev |

---

## 📡 API Reference

All routes except register/login require an authenticated session cookie.

### 🔑 Auth — `/api/auth`

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/register` | Create an account |
| `POST` | `/login` | Log in |
| `GET` | `/logout` | Log out and blacklist the token |
| `GET` | `/get-me` | Current user |

### 📋 Interview — `/api/interview`

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/stream` | Generate a report, streamed via SSE *(preferred)* |
| `POST` | `/` | Generate a report (single response) |
| `GET` | `/` | List your reports |
| `GET` | `/:interviewId` | Fetch one report |
| `POST` | `/resume/pdf/:id` | Queue an ATS résumé build → `{ jobId }` |
| `GET` | `/resume/job/:jobId` | Poll job status; returns the PDF once complete |
| `GET` | `/resume/pdf/:id` | Direct (inline) résumé compile |

### 🎙️ Mock Interview — `/api/mock`

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/start` | Start a session and generate questions |
| `POST` | `/:sessionId/answer` | Submit a spoken answer → instant scored feedback |
| `POST` | `/:sessionId/finish` | Finish and generate the overall report |
| `GET` | `/` | List your sessions |
| `GET` | `/:sessionId` | Fetch one session |

---

## ☁️ Deployment

This project runs on a **split deployment**:

### 🖥️ Backend → Render

[`render.yaml`](render.yaml) is a Blueprint that provisions the API in one step.

1. Create a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
2. In Render: **New → Blueprint** → select this repo
3. Fill in `MONGO_URI` and `GOOGLE_GENAI_API_KEY`
4. Set `CLIENT_ORIGIN` to your Vercel URL

`JWT_SECRET` is generated automatically.

### 🌐 Frontend → Vercel

1. Import the repo at [vercel.com/new](https://vercel.com/new)
2. Set **Root Directory** to `Frontend`
3. Add `VITE_API_URL` → your Render API URL
4. Deploy — [`vercel.json`](Frontend/vercel.json) handles the SPA rewrite

> ⚠️ **No trailing slashes** on `CLIENT_ORIGIN` or `VITE_API_URL`. Browsers send `Origin` without one, and a mismatch silently breaks CORS.
>
> ⚠️ The voice mock interview requires **HTTPS** — browsers block microphone access on plain HTTP. Both platforms provide TLS automatically.

---

## 📁 Project Structure

```
GenAi_FSD/
├── Backend/
│   ├── server.js                 # API entrypoint
│   ├── worker.js                 # BullMQ worker (LaTeX compiles)
│   ├── Dockerfile                # Node + Tectonic image
│   ├── src/
│   │   ├── config/               # env validation, DB connection
│   │   ├── controllers/          # auth, interview, mock
│   │   ├── middlewares/          # auth, validation, rate limit, errors
│   │   ├── models/               # User, InterviewReport, MockSession
│   │   ├── routes/
│   │   ├── services/             # Gemini calls, LaTeX pipeline, queue
│   │   ├── utils/
│   │   └── validators/           # Zod schemas
│   └── tests/                    # Jest + Supertest
├── Frontend/
│   └── src/
│       ├── app.routes.jsx
│       ├── lib/apiBase.js        # normalized API origin
│       └── features/
│           ├── auth/             # login, register, protected routes
│           ├── interview/        # dashboard, report view, SSE client
│           └── mock/             # voice mock interview + useSpeech
├── docker-compose.yml            # API + worker + Mongo + Redis
├── render.yaml                   # Render Blueprint
└── .github/workflows/ci.yml      # tests, lint, build, Docker build
```

---

## 🌍 Browser Support

The voice mock interview uses the Web Speech API — best supported in **Chrome and Edge on desktop**. Elsewhere it degrades gracefully to typed answers with an on-screen notice.

---

## 🗺️ Roadmap

* 📹 Video mock interviews with body-language feedback
* 🏢 Company-specific question banks
* 📈 Progress tracking across multiple sessions
* 🔗 LinkedIn profile import
* 👥 Peer-to-peer mock interview matching
* 📊 Recruiter-side analytics dashboard

---

## 🤝 Author

Built by **Yugank Fatehpuria**
Focused on building impactful real-world systems 🚀

---

<div align="center">

**Made with ❤️ to help people land the job**

</div>
