import os
import json
import hashlib
import shutil
from typing import List, Optional
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from dotenv import load_dotenv

load_dotenv()

from backend.database import get_db, init_db, User, Document, Topic, QuizAttempt, RevisionPlan
from backend.models import (
    LoginRequest, LoginResponse, UserProfileUpdate, DocumentOut, TopicOut,
    QuizQuestionItem, QuizSubmission, QuizEvaluationResult, GapReportSummary,
    RevisionPlanRequest, RevisionPlanResponse, ChatRequest, ChatResponse
)
from backend.ingestion import process_and_index_document
from backend.rag_engine import (
    retrieve_topic_context, generate_grounded_answer, map_past_questions_to_topics
)
from backend.diagnostic import (
    generate_diagnostic_questions, evaluate_quiz_submission,
    classify_topic_gap, generate_adaptive_revision_plan
)

# Initialize Database tables
init_db()

app = FastAPI(
    title="GapFinder AI - Diagnostic Study Assistant",
    description="AI-powered diagnostic study doctor that tests understanding with grounded questions, diagnoses knowledge gaps, and generates an adaptive revision plan.",
    version="1.0.0"
)

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "storage", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


# Simple token validation helper for demo app
def get_current_user(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> User:
    # If no header provided or demo token, default to demo student
    user_id = 1
    if authorization and authorization.startswith("Bearer "):
        token_val = authorization.replace("Bearer ", "").strip()
        try:
            if token_val.startswith("user_"):
                user_id = int(token_val.replace("user_", ""))
        except Exception:
            user_id = 1

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        # Fallback to the first available user in DB
        user = db.query(User).first()
    if not user:
        raise HTTPException(status_code=401, detail="User session not found. Please log in.")
    return user


# -------------------------------------------------------------
# AUTHENTICATION & USER PROFILE
# -------------------------------------------------------------
@app.post("/api/auth/login", response_model=LoginResponse)
def login(creds: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == creds.email).first()
    if not user or user.password_hash != hash_password(creds.password):
        # Demo convenience: if demo credentials used and DB was not seeded yet, seed or create
        if creds.email == "student@demo.com" and creds.password == "demo123":
            from backend.seed_demo import seed_all
            seed_all()
            user = db.query(User).filter(User.email == creds.email).first()
        else:
            raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = f"user_{user.id}"
    return LoginResponse(
        token=token,
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        target_exam=user.target_exam,
        daily_study_hours=user.daily_study_hours,
        days_to_exam=user.days_to_exam
    )


@app.get("/api/auth/me", response_model=LoginResponse)
def get_me(user: User = Depends(get_current_user)):
    return LoginResponse(
        token=f"user_{user.id}",
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        target_exam=user.target_exam,
        daily_study_hours=user.daily_study_hours,
        days_to_exam=user.days_to_exam
    )


@app.post("/api/auth/profile")
def update_profile(
    data: UserProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if data.full_name is not None:
        user.full_name = data.full_name
    if data.target_exam is not None:
        user.target_exam = data.target_exam
    if data.daily_study_hours is not None:
        user.daily_study_hours = data.daily_study_hours
    if data.days_to_exam is not None:
        user.days_to_exam = data.days_to_exam

    db.commit()
    return {"message": "Profile updated successfully"}


# -------------------------------------------------------------
# DOCUMENT INGESTION
# -------------------------------------------------------------
@app.get("/api/documents", response_model=List[DocumentOut])
def list_documents(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    docs = db.query(Document).filter(Document.user_id == user.id).order_by(Document.uploaded_at.desc()).all()
    return docs


@app.post("/api/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    doc_type: str = Form("notes"),  # "syllabus", "notes", or "past_paper"
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    safe_filename = os.path.basename(file.filename)
    dest_path = os.path.join(UPLOAD_DIR, f"u{user.id}_{safe_filename}")

    with open(dest_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Process and index document in ChromaDB
    res = process_and_index_document(
        file_path=dest_path,
        filename=safe_filename,
        doc_type=doc_type,
        user_id=user.id
    )

    doc_entry = Document(
        user_id=user.id,
        filename=safe_filename,
        file_path=dest_path,
        doc_type=doc_type,
        total_pages=res["total_pages"],
        chunk_count=res["chunk_count"],
        uploaded_at=datetime.now(timezone.utc)
    )
    db.add(doc_entry)
    db.commit()
    db.refresh(doc_entry)

    # If document is a syllabus, create or link topics
    if doc_type == "syllabus":
        # Extract base title from filename
        base_name = os.path.splitext(safe_filename)[0].replace("_", " ").title()
        new_topic = Topic(
            user_id=user.id,
            name=f"{base_name} Core Modules",
            category="Syllabus Ingested",
            subtopics_json=json.dumps(["Foundational Principles", "Applied Methodologies", "Exam Formulations"]),
            description=f"Auto-extracted syllabus module from {safe_filename}",
            past_paper_frequency=2,
            exam_weightage=2.0
        )
        db.add(new_topic)
        db.commit()

    # If document is a past paper, recompute topic weightages
    if doc_type == "past_paper":
        user_topics = db.query(Topic).filter(Topic.user_id == user.id).all()
        topics_payload = [
            {"id": t.id, "name": t.name, "subtopics": json.loads(t.subtopics_json or "[]")}
            for t in user_topics
        ]
        freq_map = map_past_questions_to_topics(user.id, topics_payload)
        for t in user_topics:
            count = freq_map.get(t.id, t.past_paper_frequency)
            t.past_paper_frequency = count
            t.exam_weightage = round(1.0 + (count * 0.35), 2)
        db.commit()

    return {
        "message": f"Successfully ingested {safe_filename}",
        "document_id": doc_entry.id,
        "total_pages": res["total_pages"],
        "chunk_count": res["chunk_count"]
    }


# -------------------------------------------------------------
# SYLLABUS TOPIC MAP & EXAM WEIGHTAGE
# -------------------------------------------------------------
@app.get("/api/topics", response_model=List[TopicOut])
def get_topics(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    topics = db.query(Topic).filter(Topic.user_id == user.id).all()
    results = []

    for t in topics:
        # Get latest attempt for topic
        latest_attempt = (
            db.query(QuizAttempt)
            .filter(QuizAttempt.user_id == user.id, QuizAttempt.topic_id == t.id)
            .order_by(QuizAttempt.attempt_number.desc())
            .first()
        )
        attempts_count = (
            db.query(QuizAttempt)
            .filter(QuizAttempt.user_id == user.id, QuizAttempt.topic_id == t.id)
            .count()
        )

        subtopics_list = json.loads(t.subtopics_json or "[]")

        if latest_attempt:
            acc = latest_attempt.score_percentage
            classification = classify_topic_gap(
                int(latest_attempt.correct_count),
                int(latest_attempt.total_questions),
                t.past_paper_frequency
            )
            status = classification["status"]
            color = classification["badge_color"]
            priority = classification["priority_score"]
            diag_reason = latest_attempt.diagnostic_reason
            last_date = latest_attempt.completed_at.strftime("%b %d, %Y")
        else:
            acc = None
            status = "Weak" if t.past_paper_frequency >= 4 else "Unattempted"
            color = "red" if status == "Weak" else "gray"
            priority = round((1.0 - 0.0) * (1.0 + t.past_paper_frequency * 0.25), 2)
            diag_reason = f"High exam weightage ({t.exam_weightage}x). Recommended for immediate diagnostic testing."
            last_date = None

        results.append(TopicOut(
            id=t.id,
            name=t.name,
            category=t.category or "General",
            subtopics=subtopics_list,
            description=t.description or "",
            past_paper_frequency=t.past_paper_frequency,
            exam_weightage=t.exam_weightage,
            accuracy_pct=acc,
            status=status,
            badge_color=color,
            priority_score=priority,
            diagnostic_reason=diag_reason,
            last_attempt_date=last_date,
            attempts_count=attempts_count
        ))

    # Sort topics by priority score descending
    results.sort(key=lambda x: x.priority_score or 0.0, reverse=True)
    return results


# -------------------------------------------------------------
# DIAGNOSTIC QUIZ & ANSWER EVALUATOR
# -------------------------------------------------------------
@app.get("/api/quiz/generate/{topic_id}", response_model=List[QuizQuestionItem])
def generate_quiz(topic_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    topic = db.query(Topic).filter(Topic.id == topic_id, Topic.user_id == user.id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found.")

    subtopics = json.loads(topic.subtopics_json or "[]")
    questions_raw = generate_diagnostic_questions(
        user_id=user.id,
        topic_id=topic.id,
        topic_name=topic.name,
        subtopics=subtopics,
        count=3
    )

    out = []
    for q in questions_raw:
        out.append(QuizQuestionItem(
            id=q["id"],
            topic_id=topic.id,
            topic_name=topic.name,
            question_type=q.get("question_type", "mcq"),
            question=q["question"],
            options=q.get("options", []),
            citation=q["citation"],
            source_chunk=q.get("source_chunk", ""),
            explanation=q.get("explanation"),
            correct_answer=q.get("correct_answer")
        ))
    return out


@app.post("/api/quiz/submit", response_model=QuizEvaluationResult)
def submit_quiz(
    submission: QuizSubmission,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    topic = db.query(Topic).filter(Topic.id == submission.topic_id, Topic.user_id == user.id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found.")

    subtopics = json.loads(topic.subtopics_json or "[]")
    # Fetch questions for this topic
    questions_raw = generate_diagnostic_questions(
        user_id=user.id,
        topic_id=topic.id,
        topic_name=topic.name,
        subtopics=subtopics,
        count=len(submission.answers) or 3
    )

    answers_dict = {a.question_id: a.student_answer for a in submission.answers}
    eval_res = evaluate_quiz_submission(
        topic_id=topic.id,
        topic_name=topic.name,
        questions=questions_raw,
        student_answers=answers_dict,
        exam_frequency=topic.past_paper_frequency
    )

    # Determine attempt number
    prev_attempts = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == user.id, QuizAttempt.topic_id == topic.id)
        .count()
    )
    attempt_num = prev_attempts + 1

    attempt_obj = QuizAttempt(
        user_id=user.id,
        topic_id=topic.id,
        attempt_number=attempt_num,
        score_percentage=eval_res["score_percentage"],
        total_questions=eval_res["total_questions"],
        correct_count=eval_res["correct_count"],
        answers_summary_json=json.dumps(eval_res["evaluated_answers"]),
        diagnostic_reason=eval_res["diagnostic_reason"],
        completed_at=datetime.now(timezone.utc)
    )
    db.add(attempt_obj)
    db.commit()
    db.refresh(attempt_obj)

    # Trigger automatic adaptation of the Revision Plan based on updated scores
    all_topics = db.query(Topic).filter(Topic.user_id == user.id).all()
    topics_with_gaps = []
    for t in all_topics:
        latest = (
            db.query(QuizAttempt)
            .filter(QuizAttempt.user_id == user.id, QuizAttempt.topic_id == t.id)
            .order_by(QuizAttempt.attempt_number.desc())
            .first()
        )
        acc = latest.score_percentage if latest else 0.0
        gap = classify_topic_gap(
            int(latest.correct_count) if latest else 0,
            int(latest.total_questions) if latest else 3,
            t.past_paper_frequency
        )
        topics_with_gaps.append({
            "id": t.id,
            "name": t.name,
            "status": gap["status"],
            "accuracy_pct": acc,
            "priority_score": gap["priority_score"],
            "subtopics": json.loads(t.subtopics_json or "[]")
        })

    new_plan_data = generate_adaptive_revision_plan(
        topics_with_gaps=topics_with_gaps,
        days_remaining=user.days_to_exam,
        hours_per_day=user.daily_study_hours
    )

    rev_plan = db.query(RevisionPlan).filter(RevisionPlan.user_id == user.id).first()
    if rev_plan:
        rev_plan.plan_data_json = json.dumps(new_plan_data)
        rev_plan.updated_at = datetime.now(timezone.utc)
    else:
        rev_plan = RevisionPlan(
            user_id=user.id,
            days_remaining=user.days_to_exam,
            hours_per_day=user.daily_study_hours,
            plan_data_json=json.dumps(new_plan_data)
        )
        db.add(rev_plan)
    db.commit()

    return QuizEvaluationResult(
        attempt_id=attempt_obj.id,
        topic_id=topic.id,
        topic_name=topic.name,
        score_percentage=eval_res["score_percentage"],
        total_questions=eval_res["total_questions"],
        correct_count=eval_res["correct_count"],
        status=eval_res["status"],
        badge_color=eval_res["badge_color"],
        diagnostic_reason=eval_res["diagnostic_reason"],
        evaluated_answers=eval_res["evaluated_answers"]
    )


# -------------------------------------------------------------
# GAP REPORT (CORE OUTPUT)
# -------------------------------------------------------------
@app.get("/api/gap-report", response_model=GapReportSummary)
def get_gap_report(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    topics_list = get_topics(user, db)

    weak_count = sum(1 for t in topics_list if t.status == "Weak")
    medium_count = sum(1 for t in topics_list if t.status == "Medium")
    strong_count = sum(1 for t in topics_list if t.status == "Strong")
    unattempted_count = sum(1 for t in topics_list if t.status == "Unattempted")

    total = len(topics_list)
    attempted_scores = [t.accuracy_pct for t in topics_list if t.accuracy_pct is not None]
    overall_readiness = round(sum(attempted_scores) / len(attempted_scores), 1) if attempted_scores else 0.0

    return GapReportSummary(
        total_topics=total,
        weak_count=weak_count,
        medium_count=medium_count,
        strong_count=strong_count,
        unattempted_count=unattempted_count,
        overall_readiness_pct=overall_readiness,
        topics=topics_list
    )


# -------------------------------------------------------------
# ADAPTIVE REVISION PLAN
# -------------------------------------------------------------
@app.get("/api/revision-plan", response_model=RevisionPlanResponse)
def get_revision_plan(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan_entry = db.query(RevisionPlan).filter(RevisionPlan.user_id == user.id).first()
    if not plan_entry:
        # Generate initial plan
        all_topics = db.query(Topic).filter(Topic.user_id == user.id).all()
        topics_with_gaps = []
        for t in all_topics:
            topics_with_gaps.append({
                "id": t.id,
                "name": t.name,
                "status": "Medium",
                "accuracy_pct": 50.0,
                "priority_score": round((1.0 - 0.5) * (1.0 + t.past_paper_frequency * 0.25), 2),
                "subtopics": json.loads(t.subtopics_json or "[]")
            })
        data = generate_adaptive_revision_plan(topics_with_gaps, user.days_to_exam, user.daily_study_hours)
        plan_entry = RevisionPlan(
            user_id=user.id,
            days_remaining=user.days_to_exam,
            hours_per_day=user.daily_study_hours,
            plan_data_json=json.dumps(data)
        )
        db.add(plan_entry)
        db.commit()
        db.refresh(plan_entry)

    parsed = json.loads(plan_entry.plan_data_json)
    return RevisionPlanResponse(
        id=plan_entry.id,
        days_remaining=plan_entry.days_remaining,
        hours_per_day=plan_entry.hours_per_day,
        total_study_hours=parsed.get("total_study_hours", 12.5),
        plan=parsed.get("plan", []),
        generated_at=plan_entry.updated_at.strftime("%b %d, %Y %H:%M"),
        adaptive_notes=parsed.get("adaptive_notes", "")
    )


@app.post("/api/revision-plan/generate", response_model=RevisionPlanResponse)
def regenerate_revision_plan(
    req: RevisionPlanRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    days = req.days_remaining or user.days_to_exam
    hours = req.hours_per_day or user.daily_study_hours

    user.days_to_exam = days
    user.daily_study_hours = hours
    db.commit()

    all_topics = db.query(Topic).filter(Topic.user_id == user.id).all()
    topics_with_gaps = []
    for t in all_topics:
        latest = (
            db.query(QuizAttempt)
            .filter(QuizAttempt.user_id == user.id, QuizAttempt.topic_id == t.id)
            .order_by(QuizAttempt.attempt_number.desc())
            .first()
        )
        acc = latest.score_percentage if latest else 0.0
        gap = classify_topic_gap(
            int(latest.correct_count) if latest else 0,
            int(latest.total_questions) if latest else 3,
            t.past_paper_frequency
        )
        topics_with_gaps.append({
            "id": t.id,
            "name": t.name,
            "status": gap["status"],
            "accuracy_pct": acc,
            "priority_score": gap["priority_score"],
            "subtopics": json.loads(t.subtopics_json or "[]")
        })

    data = generate_adaptive_revision_plan(topics_with_gaps, days, hours)

    plan_entry = db.query(RevisionPlan).filter(RevisionPlan.user_id == user.id).first()
    if plan_entry:
        plan_entry.days_remaining = days
        plan_entry.hours_per_day = hours
        plan_entry.plan_data_json = json.dumps(data)
        plan_entry.updated_at = datetime.now(timezone.utc)
    else:
        plan_entry = RevisionPlan(
            user_id=user.id,
            days_remaining=days,
            hours_per_day=hours,
            plan_data_json=json.dumps(data)
        )
        db.add(plan_entry)
    db.commit()
    db.refresh(plan_entry)

    return RevisionPlanResponse(
        id=plan_entry.id,
        days_remaining=plan_entry.days_remaining,
        hours_per_day=plan_entry.hours_per_day,
        total_study_hours=data.get("total_study_hours", days * hours),
        plan=data.get("plan", []),
        generated_at=datetime.now(timezone.utc).strftime("%b %d, %Y %H:%M"),
        adaptive_notes=data.get("adaptive_notes", "")
    )


# -------------------------------------------------------------
# GROUNDED TUTOR CHAT ("EXPLAIN THIS TOPIC")
# -------------------------------------------------------------
@app.post("/api/chat/explain", response_model=ChatResponse)
def explain_topic(
    chat_req: ChatRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    topic_name = "Course Material"
    if chat_req.topic_id:
        topic = db.query(Topic).filter(Topic.id == chat_req.topic_id, Topic.user_id == user.id).first()
        if topic:
            topic_name = topic.name

    # STAGE 1: Deterministic Retrieval (Search ChromaDB for top notes chunks)
    search_query = f"{topic_name} {chat_req.query}"
    retrieved_blocks = retrieve_topic_context(
        user_id=user.id,
        query_text=search_query,
        doc_type="notes",
        top_k=4
    )

    # STAGE 2: Grounded Constrained Generation with Citations
    chat_res = generate_grounded_answer(
        topic_name=topic_name,
        user_query=chat_req.query,
        retrieved_blocks=retrieved_blocks
    )

    return ChatResponse(
        answer=chat_res["answer"],
        citations=chat_res["citations"],
        grounded=chat_res["grounded"],
        retrieval_count=chat_res["retrieval_count"]
    )


# -------------------------------------------------------------
# DASHBOARD PROGRESS & ATTEMPT-OVER-ATTEMPT ANALYTICS
# -------------------------------------------------------------
@app.get("/api/dashboard/progress")
def get_dashboard_progress(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    attempts = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == user.id)
        .order_by(QuizAttempt.completed_at.asc())
        .all()
    )

    history = []
    topic_attempts = {}

    for a in attempts:
        topic = db.query(Topic).filter(Topic.id == a.topic_id).first()
        t_name = topic.name if topic else f"Topic #{a.topic_id}"

        if a.topic_id not in topic_attempts:
            topic_attempts[a.topic_id] = []
        topic_attempts[a.topic_id].append({
            "attempt_number": a.attempt_number,
            "score": a.score_percentage,
            "date": a.completed_at.strftime("%b %d")
        })

        history.append({
            "id": a.id,
            "topic_id": a.topic_id,
            "topic_name": t_name,
            "attempt_number": a.attempt_number,
            "score_percentage": a.score_percentage,
            "correct_count": a.correct_count,
            "total_questions": a.total_questions,
            "diagnostic_reason": a.diagnostic_reason,
            "completed_at": a.completed_at.strftime("%b %d, %Y %H:%M")
        })

    # Prepare progression metrics (demonstrating improvement across retakes)
    progression = []
    for t_id, att_list in topic_attempts.items():
        topic = db.query(Topic).filter(Topic.id == t_id).first()
        t_name = topic.name if topic else f"Topic #{t_id}"
        if len(att_list) > 1:
            initial = att_list[0]["score"]
            latest = att_list[-1]["score"]
            diff = round(latest - initial, 1)
        else:
            initial = att_list[0]["score"]
            latest = initial
            diff = 0.0

        progression.append({
            "topic_id": t_id,
            "topic_name": t_name,
            "initial_score": initial,
            "latest_score": latest,
            "improvement": diff,
            "total_attempts": len(att_list)
        })

    return {
        "total_attempts": len(attempts),
        "history": history,
        "topic_progression": progression
    }


# Health check
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "GapFinder AI Backend",
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


# Mount built React frontend if available
FRONTEND_DIST = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
if os.path.exists(FRONTEND_DIST):
    from fastapi.responses import FileResponse
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_path = os.path.join(FRONTEND_DIST, full_path)
        if full_path and os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))

