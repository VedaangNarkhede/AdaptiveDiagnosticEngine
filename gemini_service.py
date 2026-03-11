"""
LLM Service — Generates personalised study plans via Hugging Face Inference API.
"""

from huggingface_hub import InferenceClient
from config import settings


def _get_client():
    """Create a Hugging Face Inference client."""
    return InferenceClient(token=settings.HF_TOKEN)


async def generate_study_plan(summary: dict) -> str:
    """
    Send test results to a Hugging Face LLM and receive a 3-step study plan.

    Args:
        summary: Dict containing ability_estimate, confidence_interval,
                 topics_missed, difficulty_range, accuracy, total_questions.
    Returns:
        Formatted study plan string.
    """
    prompt = f"""You are an expert educational psychologist and tutor.

A student has just completed a Computerized Adaptive Test. Here are their results:

• Ability Score: {summary.get('ability_estimate', 0.5):.2f}  (scale: 0.1 to 1.0)
• 95% Confidence Interval: {summary.get('confidence_interval', [0, 0])}
• Standard Error: {summary.get('standard_error', 0.5):.3f}
• Total Questions Answered: {summary.get('total_questions', 0)}
• Accuracy: {summary.get('accuracy', 0) * 100:.1f}%
• Topics Where Errors Occurred: {', '.join(summary.get('topics_missed', [])) or 'None'}
• Difficulty Range Reached: {summary.get('difficulty_range', [0, 0])}

Based on these psychometric results, create a PERSONALISED 3-STEP STUDY PLAN.

For each step, provide:
1. **Step Title** — A clear action-oriented title
2. **Focus Area** — What specific topic(s) or skill(s) to work on
3. **Activities** — 2-3 concrete study activities or resources
4. **Goal** — A measurable outcome for this step

Tailor your advice to the student's demonstrated ability level and specific weaknesses.
Be encouraging but realistic. Use clear formatting with headers and bullet points."""

    try:
        client = _get_client()
        response = client.chat_completion(
            model="Qwen/Qwen2.5-Coder-32B-Instruct",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=1024,
            temperature=0.7,
        )
        return response.choices[0].message.content
    except Exception as e:
        # Fallback to offline plan if API fails
        return f"""## Study Plan (Offline Mode)

Based on your test results, here is a general study plan:

### Step 1: Review Fundamentals
Focus on the topics where you made errors: {', '.join(summary.get('topics_missed', ['general concepts']))}.
- Revisit core definitions and theorems
- Work through textbook examples
- Goal: Build solid foundational understanding

### Step 2: Practice at Your Level
Your ability estimate suggests working with {'advanced' if summary.get('ability_estimate', 0.5) > 0.7 else 'intermediate' if summary.get('ability_estimate', 0.5) > 0.4 else 'foundational'} material.
- Solve practice problems matching your difficulty range
- Focus on accuracy before speed
- Goal: Achieve consistent correct answers at your level

### Step 3: Challenge Yourself
- Attempt problems slightly above your current ability level
- Seek help when stuck — use tutoring or study groups
- Goal: Expand your comfort zone and grow

*Note: LLM was unavailable. This is a general plan. Error: {str(e)}*
"""
