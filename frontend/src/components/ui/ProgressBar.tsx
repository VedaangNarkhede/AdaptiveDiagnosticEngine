import React from 'react';
import { motion } from 'framer-motion';

interface ProgressBarProps {
    progress: number; // 0 to 100
    height?: string;
    className?: string;
    colorClass?: string;
    animated?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
    progress,
    height = 'h-2',
    className = '',
    colorClass = 'bg-primary shadow-[0_0_10px_rgba(59,130,246,0.6)]',
    animated = true
}) => {
    const safeProgress = Math.min(Math.max(progress, 0), 100);

    return (
        <div className={`w-full bg-secondary rounded-full overflow-hidden ${height} ${className}`}>
            {animated ? (
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${safeProgress}%` }}
                    transition={{ duration: 0.8, ease: "easeInOut" }}
                    className={`h-full rounded-full ${colorClass}`}
                />
            ) : (
                <div
                    className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
                    style={{ width: `${safeProgress}%` }}
                />
            )}
        </div>
    );
};
