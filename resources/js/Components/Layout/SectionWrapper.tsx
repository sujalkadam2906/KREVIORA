import React from 'react';
import { useScrollReveal } from '@/lib/motion';
import { Container } from './Container';

/**
 * SectionWrapper
 * A section wrapper driven by the blueprint's SectionComposition:
 * - background: canvas | surface | alt | none (applied via theme tokens or custom color)
 * - spacing: compact | normal | spacious | generous (vertical padding)
 * - animation: entrance + stagger + delay (scroll reveal)
 *
 * Renders children inside a Container.
 */
export interface SectionWrapperProps {
    id?: string;
    background?: 'canvas' | 'surface' | 'alt' | 'none';
    spacing?: 'compact' | 'normal' | 'spacious' | 'generous';
    maxWidth?: 'constrained' | 'wide' | 'full-bleed';
    entrance?: 'fade' | 'slide-up' | 'scale-up' | 'none';
    stagger?: boolean;
    delayMs?: number;
    emphasis?: 'high' | 'medium' | 'low';
    children: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
}

const BG_CLASSES: Record<string, string> = {
    canvas: 'bg-transparent',
    surface: 'bg-surface',
    alt: 'bg-alt',
    none: 'bg-transparent',
};

const SPACING_CLASSES: Record<string, string> = {
    compact: 'py-10 sm:py-14',
    normal: 'py-16 sm:py-20',
    spacious: 'py-24 sm:py-32',
    generous: 'py-32 sm:py-40',
};

export function SectionWrapper({
    id,
    background = 'canvas',
    spacing = 'normal',
    maxWidth = 'wide',
    entrance = 'fade',
    stagger = false,
    delayMs = 80,
    emphasis = 'medium',
    children,
    className,
    style,
}: SectionWrapperProps) {
    const { ref, cls, style: animStyle } = useScrollReveal({
        entrance,
        delayMs,
        once: true,
    });

    const combinedStyle = {
        ...style,
        ...animStyle,
        transitionDelay: stagger ? `${delayMs}ms` : animStyle.transitionDelay,
    };

    return (
        <section
            ref={ref}
            id={id}
            data-section-id={id}
            data-emphasis={emphasis}
            className={`relative section-wrapper ${SPACING_CLASSES[spacing]} ${BG_CLASSES[background]} ${cls} ${className ?? ''}`}
            style={combinedStyle}
        >
            <Container maxWidth={maxWidth}>{children}</Container>
        </section>
    );
}
