import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    animate?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
    ({ className = '', children, animate = false, ...props }, ref) => {
        const defaultClasses = "bg-card text-card-foreground p-6 rounded-2xl border border-white/5 shadow-xl backdrop-blur-xl relative overflow-hidden";

        if (animate) {
            return (
                <motion.div
                    ref={ref}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className={`${defaultClasses} ${className}`}
                    {...(props as HTMLMotionProps<"div">)}
                >
                    {/* Subtle gradient overlay for premium feel */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
                    <div className="relative z-10">{children}</div>
                </motion.div>
            );
        }

        return (
            <div ref={ref} className={`${defaultClasses} ${className}`} {...props}>
                <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
                <div className="relative z-10">{children}</div>
            </div>
        );
    }
);

Card.displayName = 'Card';
