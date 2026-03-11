import React from 'react';
import { Card } from '../ui/Card';
import { Lightbulb, Target, CalendarDays } from 'lucide-react';

interface StudyPlanCardProps {
    plan: {
        immediate_practice: string;
        concept_reinforcement: string;
        two_week_plan: string;
    };
}

export const StudyPlanCard: React.FC<StudyPlanCardProps> = ({ plan }) => {
    const steps = [
        {
            id: 'immediate',
            title: 'Step 1: Immediate Practice',
            content: plan.immediate_practice,
            icon: <Target className="w-6 h-6 text-orange-400" />,
            colorClass: 'border-orange-500/20 bg-orange-500/5',
        },
        {
            id: 'concept',
            title: 'Step 2: Concept Reinforcement',
            content: plan.concept_reinforcement,
            icon: <Lightbulb className="w-6 h-6 text-yellow-400" />,
            colorClass: 'border-yellow-500/20 bg-yellow-500/5',
        },
        {
            id: 'twoweek',
            title: 'Step 3: Two Week Improvement Plan',
            content: plan.two_week_plan,
            icon: <CalendarDays className="w-6 h-6 text-emerald-400" />,
            colorClass: 'border-emerald-500/20 bg-emerald-500/5',
        },
    ];

    return (
        <Card animate className="w-full">
            <h3 className="text-2xl font-bold mb-6 text-foreground flex items-center gap-2">
                <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">AI-Generated Study Plan</span>
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {steps.map((step, idx) => (
                    <div
                        key={step.id}
                        className={`p-6 rounded-xl border flex flex-col ${step.colorClass} transition-all hover:bg-opacity-80`}
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-black/20 rounded-lg">
                                {step.icon}
                            </div>
                            <h4 className="font-semibold text-lg">{step.title}</h4>
                        </div>
                        <p className="text-muted-foreground leading-relaxed flex-grow whitespace-pre-line">
                            {step.content}
                        </p>
                    </div>
                ))}
            </div>
        </Card>
    );
};
