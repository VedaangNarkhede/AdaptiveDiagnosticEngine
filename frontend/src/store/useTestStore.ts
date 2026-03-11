import { create } from 'zustand';
import { Question } from '../services/api';

interface TestState {
    sessionId: string | null;
    currentQuestion: Question | null;
    responses: Array<{ questionId: string; isCorrect: boolean }>;
    abilityEstimate: number;
    progress: number; // Question number
    testCompleted: boolean;

    // Actions
    startTest: (sessionId: string) => void;
    setQuestion: (question: Question | null, completed?: boolean) => void;
    submitResponse: (questionId: string, isCorrect: boolean, newAbility: number) => void;
    completeTest: () => void;
    resetTest: () => void;
}

export const useTestStore = create<TestState>((set) => ({
    sessionId: null,
    currentQuestion: null,
    responses: [],
    abilityEstimate: 0,
    progress: 1,
    testCompleted: false,

    startTest: (sessionId) => set({
        sessionId,
        currentQuestion: null,
        responses: [],
        abilityEstimate: 0,
        progress: 1,
        testCompleted: false,
    }),

    setQuestion: (question, completed = false) => set((state) => ({
        currentQuestion: question,
        testCompleted: completed || state.testCompleted,
    })),

    submitResponse: (questionId, isCorrect, newAbility) => set((state) => ({
        responses: [...state.responses, { questionId, isCorrect }],
        abilityEstimate: newAbility,
        progress: state.progress + 1,
    })),

    completeTest: () => set({ testCompleted: true }),

    resetTest: () => set({
        sessionId: null,
        currentQuestion: null,
        responses: [],
        abilityEstimate: 0,
        progress: 1,
        testCompleted: false,
    }),
}));
