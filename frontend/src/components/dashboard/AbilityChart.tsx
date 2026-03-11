import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Card } from '../ui/Card';

interface AbilityChartProps {
    data: number[];
    finalAbility: number;
}

export const AbilityChart: React.FC<AbilityChartProps> = ({ data, finalAbility }) => {
    const chartData = data.map((value, index) => ({
        question: index + 1,
        ability: Number(value.toFixed(2)),
    }));

    // Standard Error bounds for visual "confidence interval" roughly estimated 
    // Normally the API would return trajectory with standard error per step
    const finalSe = 0.5; // Example constant for presentation

    return (
        <Card animate className="w-full h-[400px] p-6 lg:p-8 flex flex-col">
            <h3 className="text-xl font-bold mb-6 text-foreground">Estimated Ability Trajectory</h3>
            <div className="flex-grow w-full h-full min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorAbility" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                        <XAxis
                            dataKey="question"
                            stroke="#a1a1aa"
                            tick={{ fill: '#a1a1aa' }}
                            tickLine={false}
                            axisLine={{ stroke: '#27272a' }}
                        />
                        <YAxis
                            domain={[-4, 4]}
                            stroke="#a1a1aa"
                            tick={{ fill: '#a1a1aa' }}
                            tickLine={false}
                            axisLine={{ stroke: '#27272a' }}
                        />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fafafa' }}
                            itemStyle={{ color: '#3b82f6' }}
                        />
                        <ReferenceLine y={finalAbility} stroke="#22c55e" strokeDasharray="3 3" label={{ position: 'top', value: 'Final', fill: '#22c55e', fontSize: 12 }} />
                        {/* Confidence boundaries mock */}
                        <ReferenceLine y={finalAbility + finalSe} stroke="#27272a" strokeDasharray="3 3" />
                        <ReferenceLine y={finalAbility - finalSe} stroke="#27272a" strokeDasharray="3 3" />

                        <Line
                            type="monotone"
                            dataKey="ability"
                            stroke="#3b82f6"
                            strokeWidth={3}
                            activeDot={{ r: 8, fill: "#3b82f6", stroke: "#09090b", strokeWidth: 2 }}
                            animationDuration={1500}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </Card>
    );
};
