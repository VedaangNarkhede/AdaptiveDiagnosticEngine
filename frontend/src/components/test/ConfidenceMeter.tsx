import React from 'react';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';

interface ConfidenceMeterProps {
    currentQuestion: number;
    abilityEstimate: number; // e.g., -3.0 to 3.0 in IRT
}

export const ConfidenceMeter: React.FC<ConfidenceMeterProps> = ({ currentQuestion, abilityEstimate }) => {
    // Map IRT ability (-3.0 to 3.0) to a 0-100 progress for visual display purely for feeling of progress
    const normalizedAbility = Math.min(Math.max(((abilityEstimate + 3) / 6) * 100, 0), 100);

    return (
        <Card animate className="w-full max-w-2xl mx-auto mb-8 bg-black/40 backdrop-blur-md border-white/10">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <span className="text-sm text-muted-foreground uppercase tracking-wider font-semibold">Question</span>
                    <div className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-300">
                        {currentQuestion}
                    </div>
                </div>

                <div className="text-right">
                    <span className="text-sm text-muted-foreground uppercase tracking-wider font-semibold">Estimated Ability</span>
                    <div className="text-2xl font-bold text-foreground">
                        {abilityEstimate.toFixed(2)}
                    </div>
                </div>
            </div>

            <div className="space-y-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Beginner</span>
                    <span>Advanced</span>
                </div>
                <ProgressBar progress={normalizedAbility} height="h-3" colorClass="bg-gradient-to-r from-indigo-500 via-primary to-cyan-400 shadow-[0_0_15px_rgba(59,130,246,0.6)]" />
            </div>
        </Card>
    );
};
