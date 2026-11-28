from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime


# Auth Schemas
class LoginRequest(BaseModel):
    email: str
    password: str



class LoginResponse(BaseModel):
    token: str
    user_id: int
    email: str
    full_name: str
    target_exam: str
    daily_study_hours: float
    days_to_exam: int


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    target_exam: Optional[str] = None
    daily_study_hours: Optional[float] = None
    days_to_exam: Optional[int] = None


# Document Schemas
class DocumentOut(BaseModel):
    id: int
    filename: str
    doc_type: str
    total_pages: int
    chunk_count: int
    uploaded_at: datetime

    class Config:
        from_attributes = True


# Topic Schemas
class TopicOut(BaseModel):
    id: int
    name: str
    category: str
    subtopics: List[str]
    description: str
    past_paper_frequency: int
    exam_weightage: float
    accuracy_pct: Optional[float] = None
    status: Optional[str] = None  # "Weak", "Medium", "Strong", "Unattempted"
    badge_color: Optional[str] = None  # "red", "yellow", "green", "gray"
    priority_score: Optional[float] = None
    diagnostic_reason: Optional[str] = None
    last_attempt_date: Optional[str] = None
    attempts_count: int = 0


# Diagnostic Quiz Schemas
class QuizQuestionOption(BaseModel):
    key: str  # "A", "B", "C", "D"
    text: str


class QuizQuestionItem(BaseModel):
    id: str
    topic_id: int
    topic_name: str
    question_type: str  # "mcq" or "short_answer"
    question: str
    options: List[str] = []
    citation: str  # "Thermodynamics_Notes.pdf, Page 4"
    source_chunk: str  # Grounded excerpt
    explanation: Optional[str] = None
    correct_answer: Optional[str] = None


class QuizSubmissionAnswer(BaseModel):
    question_id: str
    student_answer: str
    question_type: str = "mcq"


class QuizSubmission(BaseModel):
    topic_id: int
    answers: List[QuizSubmissionAnswer]


class EvaluatedAnswer(BaseModel):
    question_id: str
    question: str
    student_answer: str
    correct_answer: str
    is_correct: bool
    explanation: str
    citation: str
    source_chunk: str


class QuizEvaluationResult(BaseModel):
    attempt_id: int
    topic_id: int
    topic_name: str
    score_percentage: float
    total_questions: int
    correct_count: int
    status: str  # "Weak", "Medium", "Strong"
    badge_color: str
    diagnostic_reason: str
    evaluated_answers: List[EvaluatedAnswer]


# Gap Report Schemas
class GapReportSummary(BaseModel):
    total_topics: int
    weak_count: int
    medium_count: int
    strong_count: int
    unattempted_count: int
    overall_readiness_pct: float
    topics: List[TopicOut]


# Revision Plan Schemas
class RevisionPlanRequest(BaseModel):
    days_remaining: Optional[int] = None
    hours_per_day: Optional[float] = None


class DaySession(BaseModel):
    topic_id: int
    topic_name: str
    subtopic_focus: str
    allocated_minutes: int
    priority_rank: int
    learning_goal: str
    source_reference: str
    recommended_action: str


class DaySchedule(BaseModel):
    day_number: int
    date_label: str
    total_minutes: int
    focus_theme: str
    sessions: List[DaySession]


class RevisionPlanResponse(BaseModel):
    id: int
    days_remaining: int
    hours_per_day: float
    total_study_hours: float
    plan: List[DaySchedule]
    generated_at: str
    adaptive_notes: str


# Grounded Tutor Chat Schemas
class ChatRequest(BaseModel):
    topic_id: Optional[int] = None
    query: str
    history: List[Dict[str, str]] = []


class ChatCitation(BaseModel):
    filename: str
    page: int
    snippet: str


class ChatResponse(BaseModel):
    answer: str
    citations: List[ChatCitation]
    grounded: bool
    retrieval_count: int
