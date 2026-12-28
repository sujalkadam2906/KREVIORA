import React from 'react';

interface BadgeProps {
    status: string;
}

const STATUS_LABELS: Record<string, string> = {
    published: 'Published',
    verified: 'Verified',
    needs_review: 'Needs review',
    ready_to_edit: 'Ready to edit',
    draft: 'Draft',
};

export default function Badge({ status }: BadgeProps) {
    const normalized = status.toLowerCase().trim();
    const isSuccess = normalized === 'published' || normalized === 'verified';
    const isWarning = normalized === 'needs_review';
    const isInfo = normalized === 'ready_to_edit';

    const label =
        STATUS_LABELS[normalized] ||
        status
            .replace(/_/g, ' ')
            .replace(/^./, (char) => char.toUpperCase());

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label text-[12px] font-medium border whitespace-nowrap shrink-0 ${
                isSuccess
                    ? 'bg-app-success-bg text-app-success border-app-success/20'
                    : isWarning
                      ? 'bg-app-warning-bg text-app-warning border-app-warning/25'
                      : isInfo
                        ? 'bg-teal-tint text-teal-ink border-teal/30'
                        : 'bg-app-elevated text-app-secondary border-app-border'
            }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    isSuccess
                        ? 'bg-app-success'
                        : isWarning
                          ? 'bg-app-warning'
                          : isInfo
                            ? 'bg-teal'
                            : 'bg-app-muted'
                }`}
                aria-hidden="true"
            />
            {label}
        </span>
    );
}
