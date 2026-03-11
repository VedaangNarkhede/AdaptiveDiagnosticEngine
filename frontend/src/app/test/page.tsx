'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { adaptiveApi } from '@/services/api';
import { useTestStore } from '@/store/useTestStore';
import { QuestionCard } from '@/components/test/QuestionCard';
import { ConfidenceMeter } from '@/components/test/ConfidenceMeter';

export default function TestPage() {
    const router = useRouter();
    const {
        sessionId,
        currentQuestion,
        abilityEstimate,
        progress,
        setQuestion,
        submitResponse,
        testCompleted
    } = useTestStore();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!sessionId) {
            router.push('/');
            return;
        }

        if (testCompleted) {
            router.push('/result');
            return;
        }

        loadNextQuestion();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sessionId, testCompleted]);

    const loadNextQuestion = async () => {
        if (!sessionId) return;
        setLoading(true);
        try {
            const { data } = await adaptiveApi.getNextQuestion(sessionId);
            if (data.completed) {
                useTestStore.getState().completeTest();
                router.push('/result');
            } else {
                setQuestion(data.question, data.completed);
            }
        } catch (err) {
            console.error(err);
            // Handle error gracefully
        } finally {
            setLoading(false);
        }
    };

    const handleAnswerSubmit = async (questionId: string, isCorrect: boolean) => {
        if (!sessionId) return;
        setSubmitting(true);
        try {
            const { data } = await adaptiveApi.submitAnswer({
                session_id: sessionId,
                question_id: questionId,
                is_correct: isCorrect
            });
            submitResponse(questionId, isCorrect, data.updated_ability);
            await loadNextQuestion();
        } catch (err) {
            console.error(err);
        } finally {
            setSubmitting(false);
        }
    };

    if (!sessionId) return null; // Redirecting

    return (
        <div className="flex-grow flex flex-col p-4 md:p-8 max-w-4xl mx-auto w-full">
            <div className="mb-12 mt-8">
                <ConfidenceMeter
                    currentQuestion={progress}
                    abilityEstimate={abilityEstimate}
                />
            </div>

            <div className="flex-grow flex items-center justify-center">
                {loading ? (
                    <div className="flex flex-col items-center text-muted-foreground">
                        <svg className="animate-spin h-8 w-8 text-primary mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <p>Adapting next question...</p>
                    </div>
                ) : currentQuestion ? (
                    <QuestionCard
                        question={currentQuestion}
                        onSubmit={handleAnswerSubmit}
                        isLoading={submitting}
                    />
                ) : null}
            </div>
        </div>
    );
}
