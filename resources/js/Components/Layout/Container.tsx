import React from 'react';

/**
 * Container
 * Responsive content container driven by the blueprint's container.max_width.
 *
 * - constrained: max-w-5xl (tight editorial)
 * - wide: max-w-7xl (balanced)
 * - full-bleed: no max-width, edge-to-edge with padding
 */
export interface ContainerProps {
    maxWidth?: 'constrained' | 'wide' | 'full-bleed';
    children: React.ReactNode;
    className?: string;
}

const MAX_WIDTH_CLASSES: Record<string, string> = {
    constrained: 'max-w-5xl',
    wide: 'max-w-7xl',
    'full-bleed': 'max-w-none',
};

export function Container({ maxWidth = 'wide', children, className }: ContainerProps) {
    return (
        <div
            className={`mx-auto w-full ${MAX_WIDTH_CLASSES[maxWidth]} ${className ?? ''}`}
        >
            {children}
        </div>
    );
}
