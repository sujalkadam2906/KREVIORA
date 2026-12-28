import React from 'react';

/**
 * FeatureCard
 * A content card with optional image, heading, description, and badge.
 * Controlled hover lift and consistent padding.
 */
export interface FeatureCardProps {
    image?: string | null;
    imageAlt?: string;
    heading?: string;
    description?: string;
    badge?: string;
    features?: string[];
    hoverLift?: boolean;
    className?: string;
}

export function FeatureCard({
    image,
    imageAlt,
    heading,
    description,
    badge,
    features,
    hoverLift = true,
    className,
}: FeatureCardProps) {
    return (
        <article
            className={`overflow-hidden flex flex-col ${hoverLift ? 'group' : ''} border rounded-xl ${className ?? ''}`}
        >
            {image && (
                <div className="relative overflow-hidden h-52">
                    <img
                        src={image}
                        alt={imageAlt || heading || ''}
                        loading="lazy"
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                </div>
            )}
            <div className="p-6 flex-1 flex flex-col gap-3">
                {badge && (
                    <span
                        className="self-start px-2.5 py-0.5 text-[11px] rounded-full font-medium"
                        style={{
                            backgroundColor: '#F5EFEB',
                            color: '#705735',
                            border: '1px solid #D4C4B5',
                        }}
                    >
                        {badge}
                    </span>
                )}
                {heading && (
                    <h3 className="font-bold text-xl tracking-tight">{heading}</h3>
                )}
                {description && (
                    <p className="text-sm leading-relaxed flex-1">{description}</p>
                )}
                {features && features.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2">
                        {features.map((feat, i) => (
                            <span
                                key={i}
                                className="text-xs px-2 py-0.5 rounded"
                                style={{
                                    backgroundColor: '#F3F4F6',
                                    color: '#374151',
                                }}
                            >
                                {feat}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </article>
    );
}
