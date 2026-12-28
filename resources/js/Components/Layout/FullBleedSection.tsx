import React from 'react';

/**
 * FullBleedSection
 * A full-bleed (edge-to-edge) section with an optional inner content container.
 * Use for heroes and editorial visual sections.
 *
 * minHeight: e.g. 'min-h-[600px]', 'min-h-screen', 'min-h-[420px]'
 * alignContent: 'start' | 'center' | 'end' | 'between'
 */
export interface FullBleedSectionProps {
    children: React.ReactNode;
    minHeight?: string;
    padding?: string; // e.g. 'px-6 py-16 sm:px-12 sm:py-24'
    alignContent?: 'start' | 'center' | 'end' | 'between';
    className?: string;
    style?: React.CSSProperties;
    innerMaxWidth?: string; // e.g. 'max-w-6xl'
    innerPadding?: string; // e.g. 'px-6'
}

const ALIGN_CLASSES: Record<string, string> = {
    start: 'items-start',
    center: 'items-center',
    end: 'items-end',
    between: 'items-stretch justify-between',
};

export function FullBleedSection({
    children,
    minHeight = 'min-h-[540px]',
    padding = 'px-6 py-16 sm:px-12 sm:py-24',
    alignContent = 'start',
    className,
    style,
    innerMaxWidth = 'max-w-7xl',
    innerPadding = 'px-6',
}: FullBleedSectionProps) {
    return (
        <section
            className={`relative w-full overflow-hidden ${minHeight} ${padding} ${ALIGN_CLASSES[alignContent]} ${className ?? ''}`}
            style={style}
        >
            <div className={`mx-auto w-full ${innerMaxWidth} ${innerPadding}`}>
                {children}
            </div>
        </section>
    );
}
