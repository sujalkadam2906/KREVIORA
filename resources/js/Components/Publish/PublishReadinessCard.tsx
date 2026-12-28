import React from 'react';
import { Link } from '@inertiajs/react';
import { ReadinessReport } from './types';

interface PublishReadinessCardProps {
    projectId: number;
    readiness: ReadinessReport;
}

export default function PublishReadinessCard({
    projectId,
    readiness,
}: PublishReadinessCardProps) {
    return (
        <div className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 className="font-heading text-base font-bold text-app-primary">
                        Website Readiness Checks
                    </h3>
                    <p className="text-xs text-app-secondary mt-0.5">
                        Verified against your saved pages, confirmed business facts, and placed assets.
                    </p>
                </div>
                <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-app-elevated border border-app-border text-app-primary">
                    {readiness.passed_count} / {readiness.total_count} passed
                </span>
            </div>

            <div className="divide-y divide-app-border rounded-lg border border-app-border bg-app-elevated/40">
                {readiness.checks.map((item) => (
                    <div
                        key={item.id}
                        className="px-3.5 py-3 flex items-start justify-between gap-3"
                    >
                        <div className="flex items-start gap-2.5 min-w-0">
                            <span
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                    item.passed
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : item.blocking
                                          ? 'bg-red-50 text-red-700 border border-red-200'
                                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                                aria-hidden="true"
                            >
                                {item.passed ? '✓' : '!'}
                            </span>
                            <div className="min-w-0">
                                <div className="text-xs font-semibold text-app-primary flex items-center gap-2 flex-wrap">
                                    <span>{item.label}</span>
                                    {!item.passed && (
                                        <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-app-surface border border-app-border text-app-muted">
                                            {item.blocking ? 'Required' : 'Recommended'}
                                        </span>
                                    )}
                                </div>
                                <p className="text-[11.5px] text-app-secondary mt-0.5 break-words">
                                    {item.detail}
                                </p>
                            </div>
                        </div>

                        {!item.passed && item.id === 'zero_conflicts' && (
                            <Link
                                href={route('projects.review', projectId)}
                                className="shrink-0 text-[11.5px] font-semibold text-teal-ink hover:underline"
                            >
                                Review facts
                            </Link>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
