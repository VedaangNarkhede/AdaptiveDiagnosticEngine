"""
Pydantic models for questions and user sessions.
"""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
import uuid


# ── Question Model ───────────────────────────────────────────────────────────

class Question(BaseModel):
    """An item in the question bank with IRT parameters."""
    id: Optional[str] = Field(default=None, alias="_id")
    question_text: str
    options: list[str]
    correct_answer: int  # index into options (0-based)
    difficulty: float  # difficulty score (0.1 to 1.0)
    discrimination: float  # a parameter (0.5 to 2.5)
    topic: str
    tags: list[str] = []
    exposure_count: int = 0

    class Config:
        populate_by_name = True


# ── Response Record ──────────────────────────────────────────────────────────

class ResponseRecord(BaseModel):
    """A single answer within a session."""
    question_id: str
    question_text: str
    selected_answer: int
    correct_answer: int
    is_correct: bool
    ability_at_time: float
    standard_error_at_time: float
    information_value: float
    topic: str


# ── User Session ─────────────────────────────────────────────────────────────

class UserSession(BaseModel):
    """Tracks one adaptive test session."""
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "anonymous"
    ability_estimate: float = 0.0
    standard_error: float = 1.0
    responses: list[ResponseRecord] = []
    questions_asked: list[str] = []  # list of question _id strings
    start_time: datetime = Field(default_factory=datetime.utcnow)
    completed: bool = False
    study_plan: Optional[str] = None


# ── API Request / Response Schemas ───────────────────────────────────────────

class CreateSessionRequest(BaseModel):
    user_id: str = "anonymous"


class SubmitAnswerRequest(BaseModel):
    question_id: str
    selected_answer: int


class SessionStateResponse(BaseModel):
    session_id: str
    ability_estimate: float
    standard_error: float
    questions_answered: int
    max_questions: int
    completed: bool


class QuestionResponse(BaseModel):
    question_id: str
    question_text: str
    options: list[str]
    question_number: int
    total_questions: int
    current_ability: float
    current_se: float


class AnswerResultResponse(BaseModel):
    is_correct: bool
    correct_answer: int
    ability_estimate: float
    standard_error: float
    information_value: float
    questions_answered: int
    test_complete: bool


class TestResultsResponse(BaseModel):
    session_id: str
    ability_estimate: float
    standard_error: float
    confidence_interval: list[float]
    total_questions: int
    correct_count: int
    accuracy: float
    responses: list[ResponseRecord]
    topics_missed: list[str]
    difficulty_range: list[float]
    completed: bool


class StudyPlanResponse(BaseModel):
    study_plan: str
