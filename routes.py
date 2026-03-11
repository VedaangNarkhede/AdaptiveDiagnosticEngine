"""
FastAPI Routes — API endpoints for the adaptive testing system.
"""

from fastapi import APIRouter, HTTPException
from models import (
    CreateSessionRequest,
    SubmitAnswerRequest,
    SessionStateResponse,
    QuestionResponse,
    AnswerResultResponse,
    TestResultsResponse,
    StudyPlanResponse,
)
from session_manager import (
    create_session,
    get_session,
    get_next_question,
    submit_answer,
    get_session_results,
)
from gemini_service import generate_study_plan
from database import get_sessions_collection
from config import settings

router = APIRouter(prefix="/api", tags=["Adaptive Test"])


# ── Session Endpoints ────────────────────────────────────────────────────────

@router.post("/session", response_model=SessionStateResponse)
async def create_test_session(req: CreateSessionRequest):
    """Create a new adaptive test session."""
    session = await create_session(req.user_id)
    return SessionStateResponse(
        session_id=session["session_id"],
        ability_estimate=session["ability_estimate"],
        standard_error=session["standard_error"],
        questions_answered=0,
        max_questions=settings.MAX_QUESTIONS,
        completed=False,
    )


@router.get("/session/{session_id}", response_model=SessionStateResponse)
async def get_session_state(session_id: str):
    """Get current state of a test session."""
    session = await get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    return SessionStateResponse(
        session_id=session["session_id"],
        ability_estimate=session["ability_estimate"],
        standard_error=session["standard_error"],
        questions_answered=len(session["questions_asked"]),
        max_questions=settings.MAX_QUESTIONS,
        completed=session["completed"],
    )


# ── Question Flow ────────────────────────────────────────────────────────────

@router.get("/session/{session_id}/next")
async def get_next(session_id: str):
    """Get the next adaptively selected question."""
    session = await get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if session["completed"]:
        return {"completed": True, "message": "Test is already complete."}

    question = await get_next_question(session_id)
    if question is None:
        return {"completed": True, "message": "Test complete — no more questions."}

    return QuestionResponse(
        question_id=str(question["_id"]),
        question_text=question["question_text"],
        options=question["options"],
        question_number=len(session["questions_asked"]) + 1,
        total_questions=settings.MAX_QUESTIONS,
        current_ability=session["ability_estimate"],
        current_se=session["standard_error"],
    )


@router.post("/session/{session_id}/answer", response_model=AnswerResultResponse)
async def submit(session_id: str, req: SubmitAnswerRequest):
    """Submit an answer and get updated ability estimate."""
    result = await submit_answer(session_id, req.question_id, req.selected_answer)

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])

    return AnswerResultResponse(**result)


# ── Results & Study Plan ─────────────────────────────────────────────────────

@router.get("/session/{session_id}/results", response_model=TestResultsResponse)
async def get_results(session_id: str):
    """Get comprehensive test results."""
    results = await get_session_results(session_id)
    if not results:
        raise HTTPException(status_code=404, detail="Session not found")

    return TestResultsResponse(**results)


@router.post("/session/{session_id}/study-plan", response_model=StudyPlanResponse)
async def get_study_plan(session_id: str):
    """Generate a Gemini AI-powered study plan based on test results."""
    results = await get_session_results(session_id)
    if not results:
        raise HTTPException(status_code=404, detail="Session not found")

    # Generate study plan
    plan = await generate_study_plan(results)

    # Persist the study plan in the session
    sessions_col = get_sessions_collection()
    await sessions_col.update_one(
        {"session_id": session_id},
        {"$set": {"study_plan": plan}},
    )

    return StudyPlanResponse(study_plan=plan)
