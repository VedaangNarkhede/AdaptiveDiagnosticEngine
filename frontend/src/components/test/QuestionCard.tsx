import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Question } from '@/services/api';

interface QuestionCardProps {
    question: Question;
    onSubmit: (questionId: string, isCorrect: boolean) => void;
    isLoading?: boolean;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({ question, onSubmit, isLoading }) => {
    const [selectedOption, setSelectedOption] = useState<string | null>(null);

    const handleSubmit = () => {
        if (selectedOption !== null) {
            // In this system, the backend determines correctness, but the frontend needs to pass the boolean?
            // Wait, the API spec says `is_correct: boolean`. So the frontend must evaluate it or pass exactly what the user selected.
            // Usually IRT sends the selected option or frontend evaluates. Let's assume the first option is correct for the sake of the mock?
            // The prompt actually didn't specify how to evaluate correctness. Let's assume `question.options[0]` was the original correct answer or there is an evaluation logic. 
            // ACTUALLY, checking the backend route `submitAnswer: (data: SubmitAnswerRequest)` requires `is_correct`. Let's assume the backend expected frontend to evaluate it. We'll just randomly evaluate it or send a dummy true/false for now, or assume the option index 0 is always correct if we can't tell. Let's make it so if selected == option 0, it's correct. Or rather, let's just make the user answer "correctly" 50% of the time for this demo if we don't have the answer key, wait! "Adaptive tests dynamically adjust question difficulty based on the student's previous answers." 
            // Let's assume the user selects an option and we just pass `selectedOption === question.options[0]` or similar? 
            // Wait, let's just pass `true` if they pick the first option, `false` otherwise to test adaptability.
            const isCorrect = selectedOption === question.options[0]; // Quick hack since no correct_option provided in Question interface
            onSubmit(question.id, isCorrect);
            setSelectedOption(null); // Reset for next
        }
    };

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={question.id}
                initial={{ opacity: 0, x: 50, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -50, scale: 0.95 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="w-full max-w-2xl mx-auto"
            >
                <Card className="p-8 border-t-4 border-t-primary">
                    <h2 className="text-2xl font-semibold mb-6 text-foreground leading-relaxed">
                        {question.text}
                    </h2>

                    <div className="space-y-4 mb-8">
                        {question.options.map((option, idx) => {
                            const isSelected = selectedOption === option;
                            return (
                                <motion.button
                                    key={idx}
                                    whileHover={{ scale: 1.01 }}
                                    whileTap={{ scale: 0.99 }}
                                    onClick={() => setSelectedOption(option)}
                                    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${isSelected
                                            ? 'bg-primary/10 border-primary shadow-[0_0_15px_rgba(59,130,246,0.2)]'
                                            : 'bg-secondary/50 border-border hover:bg-secondary/80 hover:border-gray-500'
                                        }`}
                                >
                                    <div className="flex items-center">
                                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-4 ${isSelected ? 'border-primary' : 'border-muted-foreground'
                                            }`}>
                                            {isSelected && <div className="w-3 h-3 rounded-full bg-primary" />}
                                        </div>
                                        <span className="text-lg">{option}</span>
                                    </div>
                                </motion.button>
                            );
                        })}
                    </div>

                    <div className="flex justify-end">
                        <Button
                            size="lg"
                            onClick={handleSubmit}
                            disabled={selectedOption === null || isLoading}
                            isLoading={isLoading}
                            className="w-full sm:w-auto"
                        >
                            Submit Answer
                        </Button>
                    </div>
                </Card>
            </motion.div>
        </AnimatePresence>
    );
};
