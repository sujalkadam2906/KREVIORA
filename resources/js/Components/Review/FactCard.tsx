import React, { useState } from 'react';
import { FactItem, formatFactKeyLabel, PROVENANCE_META, ProvenanceType } from './types';

interface FactCardProps {
    fact: FactItem;
    busy: boolean;
    onUpdate: (factId: number, payload: { fact_value?: string; status?: 'confirmed' | 'needs_review' | 'rejected' }) => void;
    onResolveConflict: (factId: number, action: 'confirm' | 'reject', editedValue?: string) => void;
}

const STATUS_BADGE: Record<string, { label: string; classes: string }> = {
    confirmed: {
        label: 'Verified',
        classes: 'bg-app-success-bg text-app-success border-app-success/20',
    },
    needs_review: {
        label: 'Pending review',
        classes: 'bg-app-warning-bg text-app-warning border-app-warning/25',
    },
    conflicting: {
        label: 'Conflict',
        classes: 'bg-error-container text-on-error-container border-error/25',
    },
    rejected: {
        label: 'Rejected',
        classes: 'bg-app-elevated text-app-muted border-app-border line-through',
    },
    unverified: {
        label: 'Unverified',
        classes: 'bg-app-elevated text-app-secondary border-app-border',
    },
};

export default function FactCard({
    fact,
    busy,
    onUpdate,
    onResolveConflict,
}: FactCardProps) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(fact.value);
    const [showSource, setShowSource] = useState(false);

    const provenanceKey: ProvenanceType = fact.provenance || 'owner_confirmed';
    const prov = PROVENANCE_META[provenanceKey];
    const badge = STATUS_BADGE[fact.status] || STATUS_BADGE.unverified;

    const saveEdit = () => {
        const trimmed = draft.trim();
        if (!trimmed) return;
        if (fact.status === 'conflicting') {
            onResolveConflict(fact.id, 'confirm', trimmed);
        } else {
            onUpdate(fact.id, { fact_value: trimmed, status: 'confirmed' });
        }
        setEditing(false);
    };

    return (
        <article
            className={`px-4 sm:px-5 py-4 flex flex-col gap-3 transition-opacity ${
                busy ? 'opacity-60 pointer-events-none' : ''
            } ${fact.status === 'rejected' ? 'bg-app-elevated/40' : ''}`}
        >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-label text-[12.5px] font-semibold text-app-primary">
                            {formatFactKeyLabel(fact.key)}
                        </span>
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-label text-[10.5px] font-medium ${badge.classes}`}>
                            {badge.label}
                        </span>
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] ${prov.classes}`}>
                            <span className="material-symbols-outlined text-[12px]" aria-hidden="true">{prov.icon}</span>
                            {prov.label}
                        </span>
                    </div>

                    {editing ? (
                        <div className="space-y-2 pt-1">
                            <textarea
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                rows={2}
                                aria-label={`Edit ${formatFactKeyLabel(fact.key)}`}
                                className="w-full rounded-lg border border-teal bg-app-surface px-3 py-2 font-body text-[13.5px] text-app-primary focus:outline-none focus:ring-2 focus:ring-teal/25"
                            />
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={saveEdit}
                                    className="px-3 py-1.5 rounded-md bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[12px] font-semibold hover:bg-app-accent-hover"
                                >
                                    Save &amp; verify
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDraft(fact.value);
                                        setEditing(false);
                                    }}
                                    className="px-3 py-1.5 rounded-md border border-app-border bg-app-surface font-label text-[12px] text-app-secondary hover:text-app-primary"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <p className={`font-body text-[13.5px] leading-[20px] break-words ${fact.status === 'rejected' ? 'text-app-muted line-through' : 'text-app-primary'}`}>
                            {fact.value}
                        </p>
                    )}

                    {fact.conflict_explanation && fact.status === 'conflicting' && (
                        <p className="font-body text-[12px] text-on-error-container bg-error-container/60 border border-error/20 rounded-md px-2.5 py-1.5">
                            {fact.conflict_explanation}
                        </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                        <button
                            type="button"
                            onClick={() => setShowSource((prev) => !prev)}
                            className="inline-flex items-center gap-1 font-mono text-[10.5px] text-app-secondary hover:text-teal-ink transition-colors"
                        >
                            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                                {showSource ? 'expand_less' : 'source'}
                            </span>
                            {showSource ? 'Hide source details' : `Source: ${fact.source}`}
                        </button>
                    </div>

                    {showSource && (
                        <div className="rounded-lg border border-app-border bg-app-elevated/70 p-3 font-mono text-[11px] text-app-secondary space-y-1">
                            <div><strong className="text-app-primary">Source label:</strong> {fact.source}</div>
                            <div><strong className="text-app-primary">Provenance:</strong> {prov.label}</div>
                            <div><strong className="text-app-primary">Category:</strong> {fact.type}</div>
                            {fact.updated_at && <div><strong className="text-app-primary">Last updated:</strong> {fact.updated_at}</div>}
                        </div>
                    )}
                </div>

                {/* Inline Actions */}
                {!editing && (
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => {
                                setDraft(fact.value);
                                setEditing(true);
                            }}
                            className="px-2.5 py-1.5 rounded-md border border-app-border bg-app-surface font-label text-[12px] font-medium text-app-primary hover:bg-app-elevated transition-colors"
                        >
                            Edit
                        </button>
                        {fact.status !== 'confirmed' && (
                            <button
                                type="button"
                                onClick={() =>
                                    fact.status === 'conflicting'
                                        ? onResolveConflict(fact.id, 'confirm')
                                        : onUpdate(fact.id, { status: 'confirmed' })
                                }
                                className="px-2.5 py-1.5 rounded-md bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[12px] font-semibold hover:bg-app-accent-hover transition-colors"
                            >
                                Approve
                            </button>
                        )}
                        {fact.status !== 'rejected' && (
                            <button
                                type="button"
                                onClick={() =>
                                    fact.status === 'conflicting'
                                        ? onResolveConflict(fact.id, 'reject')
                                        : onUpdate(fact.id, { status: 'rejected' })
                                }
                                className="px-2.5 py-1.5 rounded-md border border-app-border bg-app-surface font-label text-[12px] font-medium text-app-secondary hover:text-error hover:border-error/30 transition-colors"
                            >
                                Reject
                            </button>
                        )}
                    </div>
                )}
            </div>
        </article>
    );
}
