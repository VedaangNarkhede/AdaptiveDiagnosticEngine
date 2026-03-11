import axios from 'axios';

const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
    headers: {
        'Content-Type': 'application/json',
    },
});

export interface StartSessionResponse {
    session_id: string;
    created_at: string;
}

export interface Question {
    id: string;
    text: string;
    options: string[];
    difficulty: number;
}

export interface NextQuestionResponse {
    question: Question | null;
    completed: boolean;
    message: string;
}

export interface SubmitAnswerRequest {
    session_id: string;
    question_id: string;
    is_correct: boolean;
}

export interface SubmitAnswerResponse {
    message: string;
    updated_ability: number;
}

export interface SessionResultResponse {
    session_id: string;
    final_ability: number;
    standard_error: number;
    responses: Array<{
        question_id: string;
        is_correct: boolean;
        difficulty: number;
    }>;
    ability_trajectory: number[];
    topics_struggled: string[];
    max_difficulty_reached: number;
}

export interface StudyPlanResponse {
    study_plan: {
        immediate_practice: string;
        concept_reinforcement: string;
        two_week_plan: string;
    };
}

export const adaptiveApi = {
    startSession: () =>
        api.post<StartSessionResponse>('/session/start'),

    getNextQuestion: (sessionId: string) =>
        api.get<NextQuestionResponse>('/question/next', { params: { session_id: sessionId } }),

    submitAnswer: (data: SubmitAnswerRequest) =>
        api.post<SubmitAnswerResponse>('/answer/submit', data),

    getSessionResult: (sessionId: string) =>
        api.get<SessionResultResponse>('/session/result', { params: { session_id: sessionId } }),

    generateStudyPlan: (sessionId: string) =>
        api.post<StudyPlanResponse>('/study-plan/generate', { session_id: sessionId }),
};

export default api;
