# GapFinder AI — AI-Powered Diagnostic Study Assistant
> **"Find what you don't know before the exam finds it for you."**
> A full-stack, AI-powered diagnostic study doctor that tests student understanding with grounded questions, diagnoses exact knowledge deficits, and dynamically recalibrates an adaptive revision schedule.

---

## 🎯 Executive Overview & The Problem

Most AI study tools act like passive chatbots: they wait for the student to ask questions. But **a student cannot ask about a knowledge gap they do not know they have**. Furthermore, standard LLMs hallucinate external internet facts that may contradict the student's specific syllabus or textbook formulations.

**GapFinder AI** operates like a **"Study Doctor"**:
1. **Ingests Course Material**: Syllabus, lecture notes, textbook chapters, and past exam papers.
2. **Builds a Topic & Exam Weightage Map**: Links past exam questions to syllabus concepts to identify high-yield topics.
3. **Administers Grounded Diagnostic Quizzes**: Every question and explanation is strictly grounded in the student's files and cites the exact filename and page number.
4. **Computes the Gap Report (Core Output)**: Triage topics into **🔴 Weak (<50%)**, **🟡 Medium (50%–79%)**, and **🟢 Strong (80%+)** with medical-style diagnostic reasoning.
5. **Prescribes an Adaptive Revision Plan**: Prioritizes high-weightage weak topics into an actionable daily schedule that **dynamically updates as the student re-tests and improves**.
6. **Grounded Tutor Assistant**: Constrained "Explain this topic" chat with guaranteed zero outside hallucination.
7. **Attempt-Over-Attempt Progress Dashboard**: Tracks score trajectory over time (e.g., *Laws of Thermodynamics: Attempt 1 (25%) ➔ Attempt 2 (50%)*).

---

## 🏗️ Architecture & Strict RAG Enforcement

```
                              ┌──────────────────────────────────────────────┐
                              │            STUDENT MATERIALS                 │
                              │ (Syllabus, Textbook Notes, Past Exam Papers) │
                              └──────────────────────┬───────────────────────┘
                                                     │
                                                     ▼
                                      [ PyMuPDF Document Parsing ]
                                  (Extract text + Page/File Metadata)
                                                     │
                                                     ▼
                                     [ Chunking & Citation Tagging ]
                                     (~600 chars, ~120 char overlap)
                                                     │
                                                     ▼
                                      [ ChromaDB Persistent Storage ]
                                   (Normalized Fast Local Vector Index)
                                                     │
                           ┌─────────────────────────┴────────────────────────┐
                           │                                                  │
                           ▼                                                  ▼
             [ STAGE A: DETERMINISTIC RETRIEVAL ]             [ PAST QUESTION FREQUENCY MATCHING ]
             - Query ChromaDB with Topic Vector               - Extract Past Exam Questions
             - Filter: user_id & doc_type='notes'             - Semantic Match to Syllabus Topics
             - Retrieve Top-K Highest Scoring Chunks          - Compute Topic Exam Weightage
             - Exact Citation: "Filename.pdf, Page X"                          │
                           │                                                   │
                           ▼                                                   ▼
             [ STAGE B: CONSTRAINED GENERATION ]              [ PRIORITY RANKING FORMULA ]
             - Pass ONLY retrieved chunks to prompt           Priority = (1 - Accuracy) * (1 + Freq * 0.25)
             - Enforce strict negative constraint:                             │
               "If not in context, state not covered"                          │
             - Produce Grounded JSON MCQs / Explanations                       │
                           │                                                   │
                           └─────────────────────────┬─────────────────────────┘
                                                     │
                                                     ▼
                                     ┌───────────────────────────────┐
                                     │     DIAGNOSTIC GAP REPORT     │
                                     │   🔴 Weak  🟡 Medium  🟢 Strong│
                                     │   Medical-Style Diagnosis     │
                                     └───────────────┬───────────────┘
                                                     │
                                                     ▼
                                     ┌───────────────────────────────┐
                                     │    ADAPTIVE REVISION PLAN     │
                                     │  (Dynamic Timetable by Hours) │
                                     └───────────────────────────────┘
```

---

## ⚡ Quickstart Guide

### Prerequisites
- **Python**: Version 3.10+
- **Node.js**: Version 18+ (Node 22 included)

### 1. Pre-Seeded Demo Credentials
Testers and evaluators can log in immediately:
- **Email**: `student@demo.com`
- **Password**: `demo123`

The database comes pre-seeded with:
- 5 ingested PDFs (Syllabus, Thermodynamics Notes, Electromagnetism Notes, Quantum Mechanics Notes, Past Exam Papers).
- 6 syllabus topics with computed exam weightages and past paper frequencies.
- Realistic historical quiz attempts demonstrating Weak, Medium, and Strong tiers.
- A pre-calculated adaptive revision schedule and progress history.

---

### 2. Running the Application

#### Option A: Unified Full-Stack Server (Recommended)
FastAPI automatically serves both the backend REST API and the pre-built React SPA on port `8000`:
```bash
# Windows
.\run.bat

# Or manually:
python -m uvicorn backend.main:app --port 8000
```
Open **[http://localhost:8000](http://localhost:8000)** in your browser!

#### Option B: Dual Development Mode (For Frontend Hot-Reloading)
Run backend and frontend independently:
```bash
# Terminal 1: Backend API
python -m uvicorn backend.main:app --reload --port 8000

# Terminal 2: React Vite Frontend
cd frontend
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser!

---

## 📂 Project Directory Structure

```
intellina-assignment/
├── backend/
│   ├── main.py                  # FastAPI application, route handlers, SPA delivery
│   ├── database.py              # SQLite SQLAlchemy models (Users, Docs, Topics, Attempts, Plans)
│   ├── models.py                # Pydantic schemas for data contracts & validation
│   ├── ingestion.py             # PyMuPDF parser, chunker (~600 chars), metadata, ChromaDB
│   ├── rag_engine.py            # Separated Retrieval (ChromaDB) & Generation (Grounded LLM)
│   ├── diagnostic.py            # Diagnostic Quiz generator, grading, gap triage, adaptive planner
│   └── seed_demo.py             # Script to initialize demo database and pre-index sample PDFs
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx        # Demo login screen with single-click student access
│   │   │   ├── Upload.jsx       # Syllabus, notes, and past paper uploader with status
│   │   │   ├── Quiz.jsx         # Diagnostic quiz with source citation badges and feedback
│   │   │   ├── GapReport.jsx    # Flagship output: Weak/Medium/Strong triage & diagnosis
│   │   │   ├── RevisionPlan.jsx # Time-budgeted adaptive timetable with day sessions
│   │   │   └── Dashboard.jsx    # Attempt-over-attempt score improvement charts
│   │   ├── components/
│   │   │   ├── Navbar.jsx       # Navigation header with active tabs & countdown badge
│   │   │   └── TopicChat.jsx    # Grounded "Explain this topic" sidebar with zero hallucination
│   │   ├── api.js               # Client API wrapper
│   │   ├── App.jsx              # Application router and state orchestration
│   │   └── main.jsx             # React DOM entry point
│   ├── package.json             # React, Vite, Tailwind CSS, Lucide Icons
│   ├── tailwind.config.js       # Custom design tokens and typography
│   └── vite.config.js           # Vite development server configuration & API proxy
├── storage/
│   ├── uploads/                 # Stored PDF and text files
│   ├── chroma_db/               # Persistent ChromaDB vector index
│   └── study_app.db             # Relational SQLite database
├── .env                         # Environment variables (GEMINI_API_KEY, DB config)
├── requirements.txt             # Python backend dependencies
└── README.md                    # Comprehensive technical documentation
```

---

## 🔬 Core Feature Breakdown

### 1. Topic Map & Exam Weightage Engine
Ingests course materials and past papers. Matches questions extracted from past papers against syllabus topics using vector similarity search.
- **Formula**: `exam_weightage = round(1.0 + (past_paper_frequency * 0.35), 2)`
- Topics that appear repeatedly in past papers receive high priority weightings.

### 2. Diagnostic Quiz with Source Citations
- Fetches source paragraphs strictly from ChromaDB study notes.
- Generates targeted multiple-choice diagnostic questions.
- Every question includes an explicit citation pill (e.g. `[Thermodynamics_Lecture_Notes.pdf, Page 1]`).
- Instant submission provides pedagogical explanations for why each choice is right or wrong.

### 3. Gap Report (The Core Diagnosis)
Aggregates quiz results and classifies topics:
- **🔴 Weak**: Accuracy < 50% (or unattempted high-weight topics).
- **🟡 Medium**: Accuracy between 50% and 79%.
- **🟢 Strong**: Accuracy 80% or higher.
- **Priority Formula**: `Priority = round((1.0 - accuracy) * (1.0 + exam_frequency * 0.25), 2)`
- **Data-Backed Diagnostic Reason**: Identifies the specific subconcept and source page missed (e.g. *"Missed 3/4 questions on Thermodynamics, specifically failing to apply First Law to adiabatic processes (Thermodynamics_Lecture_Notes.pdf, Page 1)"*).

### 4. Dynamic Adaptive Revision Plan
- Adapts to the student's constraints (e.g. *5 days remaining, 2.5 hours per day*).
- Highest priority deficits are placed into early revision slots.
- **Dynamic Feedback Loop**: When a student retakes a quiz and improves their score, the revision plan automatically updates, reducing or completing mastered topics and moving new focus areas up!

### 5. Grounded Tutor Assistant ("Explain this topic")
- Side drawer accessible from any screen.
- Performs deterministic ChromaDB semantic search over the student's notes.
- Constrained generation guarantees zero hallucination with explicit citations for every explanation.

---

## 🛠️ REST API Specification

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate student (supports demo login) |
| `GET` | `/api/auth/me` | Fetch active user profile and exam deadlines |
| `POST` | `/api/auth/profile` | Update study constraints (hours/day, days to exam) |
| `GET` | `/api/documents` | List uploaded files, page counts, chunk counts |
| `POST` | `/api/documents/upload` | Upload PDF/TXT, run PyMuPDF chunker and ChromaDB indexer |
| `GET` | `/api/topics` | Retrieve syllabus tree, exam weightages, and latest scores |
| `GET` | `/api/quiz/generate/{topic_id}` | Generate grounded diagnostic questions with citations |
| `POST` | `/api/quiz/submit` | Submit answers, evaluate correctness, update gap diagnosis |
| `GET` | `/api/gap-report` | Core output: Weak/Medium/Strong summary and reasons |
| `GET` | `/api/revision-plan` | Retrieve the active adaptive study timetable |
| `POST` | `/api/revision-plan/generate` | Recalibrate revision plan based on custom time budget |
| `POST` | `/api/chat/explain` | Grounded "Explain this topic" assistant with citations |
| `GET` | `/api/dashboard/progress` | Attempt-over-attempt score improvement analytics |
| `GET` | `/api/health` | System health check |

---

## 🛡️ Rigorous Engineering Standards
- **Zero Hallucination Guarantee**: Strict RAG design separates deterministic ChromaDB retrieval from constrained generation.
- **Resilience**: Operates in live LLM mode (with Gemini/OpenAI API key) and includes a high-fidelity local grounded synthesis engine that works offline with zero crashes.
- **Data Persistence**: SQLite relational database with SQLAlchemy ORM and persistent ChromaDB on disk.
