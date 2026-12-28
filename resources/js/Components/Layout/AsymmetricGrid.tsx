import React from 'react';

/**
 * AsymmetricGrid
 * Editorial uneven grid for portfolio / gallery sections.
 *
 * Each child can define a span via `data-span` (e.g. 'lg:col-span-8') and
 * a row span via `data-row-span`. Falls back to equal columns.
 */
export interface AsymmetricGridProps {
    children: React.ReactNode;
    cols?: number; // desktop column count (default 12)
    gap?: 'small' | 'normal' | 'large';
    className?: string;
}

const GAP_CLASSES: Record<string, string> = {
    small: 'gap-4 lg:gap-6',
    normal: 'gap-6 lg:gap-8',
    large: 'gap-8 lg:gap-10',
};

export function AsymmetricGrid({
    children,
    cols = 12,
    gap = 'normal',
    className,
}: AsymmetricGridProps) {
    const kids = React.Children.toArray(children);

    return (
        <div
            className={`relative w-full grid gap-6 ${GAP_CLASSES[gap]} ${className ?? ''}`}
            style={{
                gridTemplateColumns: `repeat(${Math.min(cols, 12)}, 1fr)`,
            }}
        >
            {kids.map((child, idx) => {
                const el = child as React.ReactElement & { props?: { 'data-span'?: string; 'data-row-span'?: string } };
                const span = el?.props?.['data-span'] ?? 'lg:col-span-6';
                const rowSpan = el?.props?.['data-row-span'] ?? '';
                return (
                    <div
                        key={idx}
                        className={`col-span-1 ${span} min-w-0 ${rowSpan}`}
                    >
                        {child}
                    </div>
                );
            })}
        </div>
    );
}
