import React from 'react';

export function InlineSpinner({ className = 'h-4 w-4' }: { className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={`inline-block rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin ${className}`}
        />
    );
}

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
    return (
        <div
            role="status"
            aria-label="Loading content"
            className="rounded-xl border border-app-border bg-app-surface p-5 space-y-3 motion-safe:animate-pulse"
        >
            <div className="h-4 w-1/3 rounded bg-app-elevated" />
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="space-y-2 pt-1">
                    <div className="h-3 w-full rounded bg-app-elevated" />
                    <div className="h-3 w-2/3 rounded bg-app-elevated" />
                </div>
            ))}
        </div>
    );
}
