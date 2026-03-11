"""
Session Manager — Orchestrates the adaptive test flow.

Coordinates between the database, adaptive engine, and API layer.
"""

from datetime import datetime
from bson import ObjectId

from database import get_questions_collection, get_sessions_collection
from adaptive_engine import (
    probability_2pl,
    fisher_information,
    select_next_item,
    compute_eap,
    should_stop,
    external_to_internal,
    internal_to_external,
)
from config import settings


async def create_session(user_id: str = "anonymous") -> dict:
    """Create and persist a new adaptive test session."""
    import uuid

    session = {
        "session_id": str(uuid.uuid4()),
        "user_id": user_id,
        "ability_estimate": 0.5,
        "standard_error": 0.5,
        "responses": [],
        "questions_asked": [],
        "start_time": datetime.utcnow(),
        "completed": False,
        "study_plan": None,
    }

    sessions_col = get_sessions_collection()
    await sessions_col.insert_one(session)
    return session


async def get_session(session_id: str) -> dict | None:
    """Retrieve a session by its session_id."""
    sessions_col = get_sessions_collection()
    return await sessions_col.find_one({"session_id": session_id})


async def get_next_question(session_id: str) -> dict | None:
    """
    Select the next optimal question using Fisher Information
    maximization at the current ability estimate.

    Returns the question dict or None if the test is complete.
    """
    session = await get_session(session_id)
    if not session or session["completed"]:
        return None

    # Check stopping criteria before selecting
    if should_stop(
        session["standard_error"],
        len(session["questions_asked"]),
        settings.TARGET_STANDARD_ERROR,
        settings.MAX_QUESTIONS,
    ):
        await _complete_session(session_id)
        return None

    # Fetch all questions from the bank
    questions_col = get_questions_collection()
    all_items = await questions_col.find().to_list(length=500)

    # Select the item that maximizes Fisher Information (Randomesque)
    asked_ids = set(session["questions_asked"])
    theta_int = external_to_internal(session["ability_estimate"])
    best_item = select_next_item(theta_int, all_items, asked_ids)

    if best_item is None:
        await _complete_session(session_id)
        return None

    # Add information value to the returned item (on internal scale for consistency)
    b_int = external_to_internal(best_item["difficulty"])
    best_item["information_value"] = fisher_information(
        theta_int,
        best_item["discrimination"],
        b_int,
    )
    best_item["_id"] = str(best_item["_id"])
    
    # Increment exposure count
    await questions_col.update_one(
        {"_id": ObjectId(best_item["_id"])},
        {"$inc": {"exposure_count": 1}}
    )

    return best_item


async def submit_answer(session_id: str, question_id: str, selected_answer: int) -> dict:
    """
    Process an answer submission:
      1. Score the answer
      2. Update ability estimate via EAP
      3. Record the response
      4. Check stopping criteria

    Returns a result dict with updated ability and status.
    """
    session = await get_session(session_id)
    if not session or session["completed"]:
        return {"error": "Session not found or already completed"}

    # Fetch the question
    questions_col = get_questions_collection()
    question = await questions_col.find_one({"_id": ObjectId(question_id)})
    if not question:
        return {"error": "Question not found"}

    # Score the response
    is_correct = selected_answer == question["correct_answer"]

    # Calculate Fisher information this item provided
    theta_int_old = external_to_internal(session["ability_estimate"])
    b_int_curr = external_to_internal(question["difficulty"])
    info_value = fisher_information(
        theta_int_old,
        question["discrimination"],
        b_int_curr,
    )

    # Build response list for EAP computation using internal scale
    past_responses = []
    for resp in session["responses"]:
        q = await questions_col.find_one({"_id": ObjectId(resp["question_id"])})
        if q:
            past_responses.append({
                "discrimination": q["discrimination"],
                "difficulty": external_to_internal(q["difficulty"]),
                "is_correct": resp["is_correct"],
            })

    # Add current response
    past_responses.append({
        "discrimination": question["discrimination"],
        "difficulty": b_int_curr,
        "is_correct": is_correct,
    })

    # Compute new ability estimate using Bayesian EAP (internal scale)
    new_ability_int, new_se_int = compute_eap(past_responses)

    # Theta clamping: limit change to max 0.35 internal units per step
    max_theta_change = 0.35
    if new_ability_int > theta_int_old + max_theta_change:
        new_ability_int = theta_int_old + max_theta_change
    elif new_ability_int < theta_int_old - max_theta_change:
        new_ability_int = theta_int_old - max_theta_change

    # Convert back to external scale (0.1 to 1.0)
    new_ability = internal_to_external(new_ability_int)
    # Scale SE approximately (divide by 6)
    new_se = new_se_int / 6.0

    # Build response record
    response_record = {
        "question_id": question_id,
        "question_text": question["question_text"],
        "selected_answer": selected_answer,
        "correct_answer": question["correct_answer"],
        "is_correct": is_correct,
        "ability_at_time": new_ability,
        "standard_error_at_time": new_se,
        "information_value": info_value,
        "topic": question.get("topic", ""),
    }

    # Update session in database
    sessions_col = get_sessions_collection()
    n_asked = len(session["questions_asked"]) + 1
    test_complete = should_stop(new_se, n_asked, settings.TARGET_STANDARD_ERROR, settings.MAX_QUESTIONS)

    update = {
        "$set": {
            "ability_estimate": new_ability,
            "standard_error": new_se,
            "completed": test_complete,
        },
        "$push": {
            "responses": response_record,
            "questions_asked": question_id,
        },
    }

    await sessions_col.update_one({"session_id": session_id}, update)

    return {
        "is_correct": is_correct,
        "correct_answer": question["correct_answer"],
        "ability_estimate": new_ability,
        "standard_error": new_se,
        "information_value": info_value,
        "questions_answered": n_asked,
        "test_complete": test_complete,
    }


async def get_session_results(session_id: str) -> dict | None:
    """Build a comprehensive results summary for the session."""
    session = await get_session(session_id)
    if not session:
        return None

    responses = session["responses"]
    correct_count = sum(1 for r in responses if r["is_correct"])
    total = len(responses)

    # Topics the student got wrong
    topics_missed = list(set(r["topic"] for r in responses if not r["is_correct"]))

    # Difficulty range reached
    difficulties = [r.get("information_value", 0) for r in responses]
    questions_col = get_questions_collection()
    diff_values = []
    for r in responses:
        q = await questions_col.find_one({"_id": ObjectId(r["question_id"])})
        if q:
            diff_values.append(q["difficulty"])

    difficulty_range = [min(diff_values), max(diff_values)] if diff_values else [0, 0]

    # 95% confidence interval
    ability = session["ability_estimate"]
    se = session["standard_error"]
    ci = [round(ability - 1.96 * se, 3), round(ability + 1.96 * se, 3)]

    return {
        "session_id": session_id,
        "ability_estimate": round(ability, 4),
        "standard_error": round(se, 4),
        "confidence_interval": ci,
        "total_questions": total,
        "correct_count": correct_count,
        "accuracy": round(correct_count / total, 4) if total > 0 else 0,
        "responses": responses,
        "topics_missed": topics_missed,
        "difficulty_range": difficulty_range,
        "completed": session["completed"],
    }


async def _complete_session(session_id: str):
    """Mark a session as completed."""
    sessions_col = get_sessions_collection()
    await sessions_col.update_one(
        {"session_id": session_id},
        {"$set": {"completed": True}},
    )
