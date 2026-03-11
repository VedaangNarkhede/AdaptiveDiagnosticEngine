import random
"""
Seed script — Populates the question bank with calibrated GRE-style items.

Difficulty scale: 0.1 (easiest) to 1.0 (hardest)
Discrimination: 3.0-6.0 (tuned for gradual ability updates on 0.1-1.0 scale)
Topics: Algebra, Vocabulary, Geometry, Data Interpretation

Run once:  python seed_questions.py
"""

import asyncio
from database import connect_db, get_questions_collection


QUESTIONS = [
    # ══════════════════════════════════════════════════════════════════════
    #  ALGEBRA  (10 questions, difficulty 0.1 → 1.0)
    # ══════════════════════════════════════════════════════════════════════
    {
        "question_text": "Solve for x: 2x + 6 = 14",
        "options": ["x = 2", "x = 4", "x = 6", "x = 8"],
        "correct_answer": 1,
        "difficulty": 0.1,
        "discrimination": 1.0,"topic": "Algebra",
        "tags": ["linear equations", "basic"],
    },
    {
        "question_text": "What is the value of 3² + 4²?",
        "options": ["7", "25", "12", "49"],
        "correct_answer": 1,
        "difficulty": 0.2,
        "discrimination": 0.95,"topic": "Algebra",
        "tags": ["exponents", "basic"],
    },
    {
        "question_text": "Factor the expression: x² − 9",
        "options": ["(x−3)(x+3)", "(x−9)(x+1)", "(x−3)²", "(x+3)²"],
        "correct_answer": 0,
        "difficulty": 0.3,
        "discrimination": 1.48,"topic": "Algebra",
        "tags": ["factoring", "difference of squares"],
    },
    {
        "question_text": "Solve: x² − 5x + 6 = 0",
        "options": ["x = 1, 6", "x = 2, 3", "x = −2, −3", "x = −1, 6"],
        "correct_answer": 1,
        "difficulty": 0.4,
        "discrimination": 1.08,"topic": "Algebra",
        "tags": ["quadratic", "factoring"],
    },
    {
        "question_text": "If f(x) = 2x³ − 3x + 1, what is f(2)?",
        "options": ["11", "13", "9", "15"],
        "correct_answer": 0,
        "difficulty": 0.5,
        "discrimination": 1.38,"topic": "Algebra",
        "tags": ["functions", "evaluation"],
    },
    {
        "question_text": "Find the sum of the roots of 2x² + 6x − 8 = 0",
        "options": ["−3", "3", "4", "−4"],
        "correct_answer": 0,
        "difficulty": 0.6,
        "discrimination": 0.98,"topic": "Algebra",
        "tags": ["quadratic", "Vieta's formulas"],
    },
    {
        "question_text": "Simplify: log₂(8) + log₂(4)",
        "options": ["5", "7", "12", "32"],
        "correct_answer": 0,
        "difficulty": 0.7,
        "discrimination": 0.98,"topic": "Algebra",
        "tags": ["logarithms"],
    },
    {
        "question_text": "If 3^(2x) = 81, what is x?",
        "options": ["1", "2", "3", "4"],
        "correct_answer": 1,
        "difficulty": 0.8,
        "discrimination": 0.76,"topic": "Algebra",
        "tags": ["exponential equations"],
    },
    {
        "question_text": "Find the remainder when x⁴ + x² + 1 is divided by x + 1",
        "options": ["1", "3", "0", "−1"],
        "correct_answer": 1,
        "difficulty": 0.9,
        "discrimination": 1.17,"topic": "Algebra",
        "tags": ["polynomial division", "remainder theorem"],
    },
    {
        "question_text": "How many real solutions does x⁴ − 8x² + 16 = 0 have?",
        "options": ["0", "1", "2", "4"],
        "correct_answer": 2,
        "difficulty": 1.0,
        "discrimination": 0.78,"topic": "Algebra",
        "tags": ["polynomial", "substitution"],
    },

    # ══════════════════════════════════════════════════════════════════════
    #  VOCABULARY  (10 GRE-style questions, difficulty 0.1 → 1.0)
    # ══════════════════════════════════════════════════════════════════════
    {
        "question_text": "Select the word most similar in meaning to BENEVOLENT:",
        "options": ["Hostile", "Kind", "Indifferent", "Cunning"],
        "correct_answer": 1,
        "difficulty": 0.1,
        "discrimination": 0.85,"topic": "Vocabulary",
        "tags": ["synonyms", "basic"],
    },
    {
        "question_text": "Choose the antonym of ABUNDANT:",
        "options": ["Plentiful", "Scarce", "Moderate", "Lavish"],
        "correct_answer": 1,
        "difficulty": 0.2,
        "discrimination": 1.41,"topic": "Vocabulary",
        "tags": ["antonyms", "basic"],
    },
    {
        "question_text": "EPHEMERAL most nearly means:",
        "options": ["Eternal", "Short-lived", "Tangible", "Mysterious"],
        "correct_answer": 1,
        "difficulty": 0.35,
        "discrimination": 1.05,"topic": "Vocabulary",
        "tags": ["definitions", "intermediate"],
    },
    {
        "question_text": "The politician's speech was deliberately _____, designed to avoid any clear commitment. Select the best word:",
        "options": ["Eloquent", "Ambiguous", "Concise", "Fervent"],
        "correct_answer": 1,
        "difficulty": 0.45,
        "discrimination": 1.21,"topic": "Vocabulary",
        "tags": ["sentence completion", "context clues"],
    },
    {
        "question_text": "UBIQUITOUS is most opposite in meaning to:",
        "options": ["Omnipresent", "Rare", "Uniform", "Ordinary"],
        "correct_answer": 1,
        "difficulty": 0.55,
        "discrimination": 1.4,"topic": "Vocabulary",
        "tags": ["antonyms", "intermediate"],
    },
    {
        "question_text": "Select the word that best completes: The scientist's _____ approach to research left no detail unexamined.",
        "options": ["Cursory", "Meticulous", "Haphazard", "Superficial"],
        "correct_answer": 1,
        "difficulty": 0.65,
        "discrimination": 0.89,"topic": "Vocabulary",
        "tags": ["sentence completion", "context clues"],
    },
    {
        "question_text": "LOQUACIOUS most nearly means:",
        "options": ["Reserved", "Talkative", "Deceptive", "Generous"],
        "correct_answer": 1,
        "difficulty": 0.75,
        "discrimination": 1.13,"topic": "Vocabulary",
        "tags": ["definitions", "advanced"],
    },
    {
        "question_text": "PERFUNCTORY is most opposite in meaning to:",
        "options": ["Thorough", "Careless", "Efficient", "Routine"],
        "correct_answer": 0,
        "difficulty": 0.85,
        "discrimination": 1.33,"topic": "Vocabulary",
        "tags": ["antonyms", "advanced"],
    },
    {
        "question_text": "Despite his _____ demeanor, the diplomat harbored deep _____ about the treaty's consequences.",
        "options": [
            "sanguine ... optimism",
            "placid ... misgivings",
            "bellicose ... enthusiasm",
            "timorous ... confidence",
        ],
        "correct_answer": 1,
        "difficulty": 0.9,
        "discrimination": 1.19,"topic": "Vocabulary",
        "tags": ["sentence completion", "dual blank", "advanced"],
    },
    {
        "question_text": "TENDENTIOUS most nearly means:",
        "options": ["Impartial", "Promoting a viewpoint", "Gentle", "Uncertain"],
        "correct_answer": 1,
        "difficulty": 1.0,
        "discrimination": 0.78,"topic": "Vocabulary",
        "tags": ["definitions", "expert"],
    },

    # ══════════════════════════════════════════════════════════════════════
    #  GEOMETRY  (6 questions, difficulty 0.1 → 0.8)
    # ══════════════════════════════════════════════════════════════════════
    {
        "question_text": "What is the area of a circle with radius 5?",
        "options": ["25π", "10π", "50π", "5π"],
        "correct_answer": 0,
        "difficulty": 0.1,
        "discrimination": 0.93,"topic": "Geometry",
        "tags": ["area", "circle", "basic"],
    },
    {
        "question_text": "In a right triangle, if one leg is 3 and another is 4, what is the hypotenuse?",
        "options": ["6", "7", "5", "8"],
        "correct_answer": 2,
        "difficulty": 0.2,
        "discrimination": 1.16,"topic": "Geometry",
        "tags": ["Pythagorean theorem"],
    },
    {
        "question_text": "What is the value of sin(π/6)?",
        "options": ["√3/2", "1/2", "√2/2", "1"],
        "correct_answer": 1,
        "difficulty": 0.4,
        "discrimination": 1.16,"topic": "Geometry",
        "tags": ["trigonometry", "unit circle"],
    },
    {
        "question_text": "Find the distance between points (1, 2) and (4, 6)",
        "options": ["3", "5", "7", "√7"],
        "correct_answer": 1,
        "difficulty": 0.5,
        "discrimination": 0.73,"topic": "Geometry",
        "tags": ["distance formula", "coordinate geometry"],
    },
    {
        "question_text": "What is the volume of a sphere with radius 3?",
        "options": ["36π", "27π", "108π", "12π"],
        "correct_answer": 0,
        "difficulty": 0.65,
        "discrimination": 1.49,"topic": "Geometry",
        "tags": ["volume", "sphere"],
    },
    {
        "question_text": "In triangle ABC, if a = 7, b = 8, C = 60°, find c using the law of cosines",
        "options": ["√57", "√113", "9", "√65"],
        "correct_answer": 0,
        "difficulty": 0.85,
        "discrimination": 1.03,"topic": "Geometry",
        "tags": ["law of cosines", "trigonometry"],
    },

    # ══════════════════════════════════════════════════════════════════════
    #  DATA INTERPRETATION  (7 questions, difficulty 0.15 → 0.95)
    # ══════════════════════════════════════════════════════════════════════
    {
        "question_text": "A fair coin is flipped 3 times. What is P(exactly 2 heads)?",
        "options": ["1/4", "3/8", "1/2", "1/8"],
        "correct_answer": 1,
        "difficulty": 0.15,
        "discrimination": 0.81,"topic": "Data Interpretation",
        "tags": ["probability", "binomial"],
    },
    {
        "question_text": "What is the expected value of a fair six-sided die?",
        "options": ["3", "3.5", "4", "2.5"],
        "correct_answer": 1,
        "difficulty": 0.25,
        "discrimination": 0.81,"topic": "Data Interpretation",
        "tags": ["expected value", "basic"],
    },
    {
        "question_text": "How many ways can you arrange 5 books on a shelf?",
        "options": ["25", "120", "60", "720"],
        "correct_answer": 1,
        "difficulty": 0.4,
        "discrimination": 1.26,"topic": "Data Interpretation",
        "tags": ["permutations", "factorial"],
    },
    {
        "question_text": "If P(A) = 0.3 and P(B) = 0.5 and A, B are independent, find P(A ∩ B)",
        "options": ["0.8", "0.15", "0.2", "0.35"],
        "correct_answer": 1,
        "difficulty": 0.5,
        "discrimination": 0.94,"topic": "Data Interpretation",
        "tags": ["probability", "independence"],
    },
    {
        "question_text": "In a normal distribution, approximately what percentage falls within 2 standard deviations of the mean?",
        "options": ["68%", "90%", "95%", "99%"],
        "correct_answer": 2,
        "difficulty": 0.6,
        "discrimination": 1.29,"topic": "Data Interpretation",
        "tags": ["normal distribution", "empirical rule"],
    },
    {
        "question_text": "What is the variance of X if E[X] = 5 and E[X²] = 30?",
        "options": ["5", "25", "10", "15"],
        "correct_answer": 0,
        "difficulty": 0.75,
        "discrimination": 0.83,"topic": "Data Interpretation",
        "tags": ["variance", "statistics"],
    },
    {
        "question_text": "Using Bayes' theorem: if P(D) = 0.01, P(+|D) = 0.99, P(+|¬D) = 0.05, what is P(D|+)?",
        "options": ["≈ 0.167", "≈ 0.99", "≈ 0.5", "≈ 0.01"],
        "correct_answer": 0,
        "difficulty": 0.95,
        "discrimination": 1.01,"topic": "Data Interpretation",
        "tags": ["Bayes theorem", "conditional probability"],
    },
]


async def seed():
    """Seed the database with calibrated GRE-style questions."""
    await connect_db()

    col = get_questions_collection()

    # Clear existing questions
    result = await col.delete_many({})
    print(f"[Seed] Cleared {result.deleted_count} existing questions.")

    # Insert new questions
    result = await col.insert_many(QUESTIONS)
    print(f"[Seed] Inserted {len(result.inserted_ids)} questions.")
    print(f"[Seed] Difficulty range: 0.1 to 1.0")
    print(f"[Seed] Discrimination range: 0.7 to 1.5")

    # Summary by topic
    pipeline = [{"$group": {"_id": "$topic", "count": {"$sum": 1}}}]
    async for doc in col.aggregate(pipeline):
        print(f"  • {doc['_id']}: {doc['count']} questions")

    print("[Seed] Done ✓")


if __name__ == "__main__":
    asyncio.run(seed())
