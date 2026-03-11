# HighScore Adaptive Testing Engine

An AI-driven Computerized Adaptive Testing (CAT) prototype built with FastAPI, MongoDB, and Hugging Face.

## 🚀 How to Run the Project

### Prerequisites
- Python 3.10+
- MongoDB instance (local or Atlas)

### 1. Setup Environment
Clone the repository and install dependencies:
```bash
pip install -r requirements.txt
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory:
```env
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/?retryWrites=true&w=majority
DATABASE_NAME=adaptive_testing
HF_TOKEN=your_hugging_face_token
MAX_QUESTIONS=10
TARGET_STANDARD_ERROR=0.01
```

### 3. Seed the Database
Populate the item bank with calibrated questions (Algebra, Geometry, Vocabulary, Data Interpretation):
```bash
python seed_questions.py
```

### 4. Run the Server
Start the FastAPI backend:
```bash
python -m uvicorn main:app --host 127.0.0.1 --port 8003
```
Open `http://127.0.0.1:8003` in your browser to start the test!

---

## 🧠 Adaptive Algorithm Logic

This system implements a professional-grade psychometric engine based on **Item Response Theory (IRT)**.

1. **2-Parameter Logistic (2PL) Model:** The probability of a correct answer is calculated using the student's latent ability ($\theta$), the question's difficulty ($b$), and its discrimination ($a$).
2. **Standardized IRT Scale vs. Display Scale:** Computations happen on a true latent scale (`-3.0` to `+3.0`). Results are smoothly mapped to a user-friendly `0.1` to `1.0` scale for the frontend.
3. **Randomesque Item Selection with Exposure Control:** To maximize measurement precision without over-exposing the same items, the engine calculates the **Fisher Information** of available items, applies a penalty based on `exposure_count`, and randomly selects the next item from the top 5 highest-information candidates.
4. **Bayesian Expected A Posteriori (EAP) Estimation:** After every answer, the student's ability is re-estimated using Gauss-Hermite quadrature across the internal scale, integrating the likelihood of their responses with a standard normal prior $N(0,1)$.
5. **Theta Clamping:** To prevent unrealistic ability spikes early in the test (e.g., jumping from 0.5 to 0.94 after one correct answer), the maximum ability update per question is clamped to `0.35` internal units. 

---

## 🤖 AI Log

**Usage of AI Tools (Agentic Pair Programming):**
- **Architecture & Scaffolding:** AI agent quickly generated the foundational FastAPI backend, Pydantic data models, and MongoDB connection logic, drastically reducing boilerplate time.
- **Mathematical Implementations:** AI accurately translated psychometric theory (Fisher Information, Gaussian Quadrature for EAP) into efficient, vectorized NumPy operations.
- **Frontend Prototyping:** AI rapidly built a modern, glassmorphism UI with vanilla JS to seamlessly interact with the API layer and render dynamic progress gauges.
- **LLM Integration:** AI successfully integrated the Hugging Face Inference SDK to generate dynamic study plans based on the final psychometric summary metrics.

**Challenges & Fixes:**
- **Mathematical Alignment Constraints:** The initial logic applied typical IRT equations directly to the assignment's requested `0.1-1.0` difficulty scale, resulting in distorted probabilities and massive single-question ability spikes. We resolved this through architectural redesign—separating the mathematical scale (`-3` to `+3`) from the presentation scale (`0.1` to `1.0`), re-calibrating discrimination bounds (`0.7` to `1.5`), and introducing exposure penalties and theta clamping logic.
- **Model API Routing:** Initial LLM integration used Gemini, but quota exhausted quickly. When transitioning to the Hugging Face free tier, the first suggested models lacked chat-completion support. The AI quickly searched for and swapped in `Qwen/Qwen2.5-Coder-32B-Instruct` successfully.

---

## 📚 API Documentation

The backend provides a RESTful API to manage the adaptive test lifecycle.

### `POST /api/session`
- **Description:** Initializes a new adaptive test session.
- **Body:** `{"user_id": "string"}` (optional)
- **Returns:** Session ID, starting ability, max questions.

### `GET /api/session/{session_id}/next`
- **Description:** Retrieves the next optimal question based on maximum adjusted Fisher Information for the current ability estimate.
- **Returns:** Question document (text, options, ID) without the correct answer.

### `POST /api/session/{session_id}/answer`
- **Description:** Submits a student's answer, scores it, recalibrates their latent ability estimate using Bayesian EAP, and updates the session.
- **Body:** `{"question_id": "string", "selected_answer": 1}`
- **Returns:** Correctness boolean, new internal ability estimate, new standard error, completion status.

### `GET /api/session/{session_id}/results`
- **Description:** Fetches the comprehensive final results summary once the test determines the stopping criteria is met.
- **Returns:** Final ability estimate, accuracy, 95% Confidence Interval, difficulty range reached, and topics missed.

### `POST /api/session/{session_id}/study-plan`
- **Description:** Sends the final results summary to the Hugging Face LLM to generate a personalized 3-step actionable study plan.
- **Returns:** Markdown formatted string containing the study plan. 
