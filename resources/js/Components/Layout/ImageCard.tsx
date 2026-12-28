import React from 'react';

/**
 * ImageCard
 * A treated image with controlled aspect ratio, crop, and optional hover lift.
 * Never distorts: always object-cover with a defined aspect ratio.
 *
 * aspectRatio: '16:9' | '3:2' | '4:3' | '2:1' | '1:1' | 'full'
 * crop: 'center' | 'top' | 'bottom'
 */
export interface ImageCardProps {
    src: string;
    alt: string;
    aspectRatio?: '16:9' | '3:2' | '4:3' | '2:1' | '1:1' | 'full';
    crop?: 'center' | 'top' | 'bottom';
    height?: string; // e.g. 'h-64', 'h-80', 'h-[460px]'
    hoverLift?: boolean;
    rounded?: string; // e.g. 'rounded-xl'
    border?: boolean;
    className?: string;
    style?: React.CSSProperties;
    loading?: 'eager' | 'lazy';
}

const ASPECT_RATIO_STYLES: Record<string, string> = {
    '16:9': 'aspect-[16/9]',
    '3:2': 'aspect-[3/2]',
    '4:3': 'aspect-[4/3]',
    '2:1': 'aspect-[2/1]',
    '1:1': 'aspect-[1/1]',
    full: 'aspect-auto',
};

const CROP_CLASSES: Record<string, string> = {
    center: 'object-center',
    top: 'object-top',
    bottom: 'object-bottom',
};

export function ImageCard({
    src,
    alt,
    aspectRatio = '4:3',
    crop = 'center',
    height,
    hoverLift = false,
    rounded = 'rounded-xl',
    border = true,
    className,
    style,
    loading = 'lazy',
}: ImageCardProps) {
    return (
        <div
            className={`relative overflow-hidden ${rounded} ${border ? 'border' : ''} ${className ?? ''}`}
            style={{
                borderColor: style?.borderColor ?? undefined,
                backgroundColor: style?.backgroundColor ?? undefined,
            }}
        >
            <img
                src={src}
                alt={alt}
                loading={loading}
                fetchPriority={loading === 'eager' ? 'high' : undefined}
                className={`w-full block ${ASPECT_RATIO_STYLES[aspectRatio]} ${CROP_CLASSES[crop]} object-cover ${hoverLift ? 'transition-transform duration-500 group-hover:scale-105' : ''} ${height ?? ''}`}
                style={style}
            />
        </div>
    );
}
