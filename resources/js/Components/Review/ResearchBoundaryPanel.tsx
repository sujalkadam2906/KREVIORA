import React from 'react';
import { ResearchBoundary } from './types';

export default function ResearchBoundaryPanel({ boundary }: { boundary: ResearchBoundary }) {
    return (
        <div className="rounded-xl border border-app-border bg-app-surface overflow-hidden">
            <div className="px-5 py-4 border-b border-app-border flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 className="font-title text-[15px] font-semibold text-app-primary">
                        External research boundary
                    </h3>
                    <p className="font-body text-[12px] text-app-secondary">
                        Live web search provider is not connected yet. Only URLs you submitted are safely fetched and isolated.
                    </p>
                </div>
                <span className="rounded-full border border-app-border bg-app-elevated px-2.5 py-0.5 font-mono text-[10.5px] text-app-secondary">
                    Live search: Off
                </span>
            </div>

            {boundary.sources.length === 0 ? (
                <p className="px-5 py-7 text-center font-body text-[13px] text-app-secondary">
                    No external URLs attached to this project.
                </p>
            ) : (
                <ul className="divide-y divide-app-border">
                    {boundary.sources.map((src) => (
                        <li key={src.evidence_id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="font-label text-[13px] font-medium text-app-primary truncate">
                                    {src.title}
                                </p>
                                <p className="font-mono text-[10.5px] text-app-secondary truncate">
                                    {src.source_url}
                                    {src.retrieved_at ? ` · Retrieved ${src.retrieved_at.slice(0, 10)}` : ''}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 shrink-0 font-mono text-[10px]">
                                <span className="rounded-full border border-app-border bg-app-elevated px-2 py-0.5 text-app-secondary">
                                    {src.extracted_facts_count} facts
                                </span>
                                {src.conflict_count > 0 && (
                                    <span className="rounded-full border border-app-warning/30 bg-app-warning-bg px-2 py-0.5 text-app-warning">
                                        {src.conflict_count} conflicts
                                    </span>
                                )}
                                <span className="rounded-full border border-teal/25 bg-teal-tint px-2 py-0.5 text-teal-ink">
                                    {src.reliability.replace(/_/g, ' ')}
                                </span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <div className="px-5 py-3 bg-app-elevated/60 border-t border-app-border flex flex-wrap gap-3 font-mono text-[10px] text-app-secondary">
                <span>SSRF guard: Active</span>
                <span>Redirect validation: Active</span>
                <span>Prompt-injection envelope: Active</span>
                <span>Owner facts protected: Yes</span>
            </div>
        </div>
    );
}
