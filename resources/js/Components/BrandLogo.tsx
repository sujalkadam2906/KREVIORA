import React from 'react';

export interface BrandLogoProps {
    /**
     * 'horizontal': Full KREVIORA wordmark + geometric K symbol
     * 'symbol': Compact logo display
     */
    variant?: 'horizontal' | 'symbol';
    themeMode?: 'auto' | 'light' | 'dark';
    className?: string;
    iconClassName?: string;
    textClassName?: string;
}

/**
 * Geometric K symbol extracted from the approved KREVIORA Stitch brand assets.
 */
export function BrandSymbol({
    className = 'h-7 w-auto',
}: {
    themeMode?: 'auto' | 'light' | 'dark';
    className?: string;
}) {
    return (
        <img
            src="/images/kreviora-logo.png"
            alt="KREVIORA"
            className={`object-contain shrink-0 ${className}`}
        />
    );
}

/**
 * Primary KREVIORA Brand Component using the verified Stitch logo asset.
 */
export default function BrandLogo({
    variant = 'horizontal',
    className = '',
    iconClassName = 'h-7 w-auto',
}: BrandLogoProps) {
    if (variant === 'symbol') {
        return <BrandSymbol className={iconClassName || className} />;
    }

    return (
        <div className={`inline-flex items-center shrink-0 ${className}`}>
            <img
                src="/images/kreviora-logo.png"
                alt="KREVIORA"
                className={`h-[28px] w-auto object-contain ${iconClassName !== 'h-7 w-auto' ? iconClassName : ''}`}
            />
        </div>
    );
}
