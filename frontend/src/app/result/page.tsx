'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { adaptiveApi, SessionResultResponse, StudyPlanResponse } from '@/services/api';
import { useTestStore } from '@/store/useTestStore';
import { AbilityChart } from '@/components/dashboard/AbilityChart';
import { StudyPlanCard } from '@/components/dashboard/StudyPlanCard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function ResultPage() {
    const router = useRouter();
    const { sessionId, testCompleted, resetTest } = useTestStore();

    const [result, setResult] = useState<SessionResultResponse | null>(null);
    const [studyPlan, setStudyPlan] = useState<StudyPlanResponse['study_plan'] | null>(null);

    const [loadingResult, setLoadingResult] = useState(true);
    const [loadingPlan, setLoadingPlan] = useState(false);

    useEffect(() => {
        if (!sessionId || !testCompleted) {
            router.push('/');
            return;
        }

        const fetchResults = async () => {
            try {
                const { data } = await adaptiveApi.getSessionResult(sessionId);
                setResult(data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoadingResult(false);
            }
        };

        fetchResults();
    }, [sessionId, testCompleted, router]);

    const handleGeneratePlan = async () => {
        if (!sessionId) return;
        setLoadingPlan(true);
        try {
            const { data } = await adaptiveApi.generateStudyPlan(sessionId);
            setStudyPlan(data.study_plan);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingPlan(false);
        }
    };

    const handleRestart = () => {
        resetTest();
        router.push('/');
    };

    if (loadingResult) {
        return (
            <div className="flex-grow flex items-center justify-center">
                <div className="flex flex-col items-center text-muted-foreground">
                    <svg className="animate-spin h-10 w-10 text-primary mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <h2 className="text-xl">Analyzing performance...</h2>
                </div>
            </div>
        );
    }

    if (!result) return null;

    return (
        <div className="flex-grow flex flex-col p-4 py-12 max-w-6xl mx-auto w-full space-y-8">
            <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
                <Card className="col-span-1 md:col-span-1 flex flex-col items-center justify-center py-8">
                    <span className="text-muted-foreground text-sm uppercase tracking-wide font-bold mb-2">Final Estimated Ability</span>
                    <div className="text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
                        {result.final_ability.toFixed(2)}
                    </div>
                    <p className="text-sm text-center text-muted-foreground mt-4 px-4">
                        Standard Error: &plusmn;{result.standard_error.toFixed(2)}
                    </p>
                </Card>

                <Card className="col-span-1 md:col-span-2">
                    <AbilityChart
                        data={result.ability_trajectory}
                        finalAbility={result.final_ability}
                    />
                </Card>
            </motion.div>

            <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
                <Card>
                    <h3 className="text-xl font-bold mb-4 text-foreground">Topics to Review</h3>
                    {result.topics_struggled.length > 0 ? (
                        <ul className="space-y-3">
                            {result.topics_struggled.map((topic, idx) => (
                                <li key={idx} className="flex items-center gap-3">
                                    <div className="w-2 h-2 rounded-full bg-red-400" />
                                    <span className="text-muted-foreground capitalize">{topic}</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-muted-foreground">Great job! You didn't struggle with any specific topics consistently.</p>
                    )}
                </Card>

                <Card className="flex flex-col justify-center">
                    <h3 className="text-xl font-bold mb-2 text-foreground">Highest Difficulty Reached</h3>
                    <div className="text-4xl font-bold text-orange-400 mb-2">
                        {result.max_difficulty_reached.toFixed(2)}
                    </div>
                    <p className="text-sm text-muted-foreground">
                        This indicates the most challenging question level you encountered during the adaptive session.
                    </p>
                </Card>
            </motion.div>

            <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
            >
                {!studyPlan ? (
                    <Card className="flex flex-col items-center py-12 bg-primary/5 border-primary/20">
                        <h3 className="text-2xl font-bold mb-4">Want a personalized roadmap?</h3>
                        <p className="text-muted-foreground text-center max-w-lg mb-8">
                            Based on your specific performance pattern, our AI can generate a targeted 3-step action plan to help you improve.
                        </p>
                        <Button size="lg" onClick={handleGeneratePlan} isLoading={loadingPlan}>
                            Generate AI Study Plan
                        </Button>
                    </Card>
                ) : (
                    <StudyPlanCard plan={studyPlan} />
                )}
            </motion.div>

            <div className="flex justify-center pt-8">
                <Button variant="outline" size="lg" onClick={handleRestart}>
                    Take Another Test
                </Button>
            </div>
        </div>
    );
}
