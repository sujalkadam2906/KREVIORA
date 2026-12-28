import React, { useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import FactCard from '@/Components/Review/FactCard';
import AssetInventoryPanel from '@/Components/Review/AssetInventoryPanel';
import ResearchBoundaryPanel from '@/Components/Review/ResearchBoundaryPanel';
import {
    AssetInventory,
    EvidenceItem,
    FactItem,
    formatFactKeyLabel,
    ResearchBoundary,
} from '@/Components/Review/types';
import { CANONICAL_THEME_IDS } from '@/Components/Projects/types';
import { normalizeThemeId, PrimaryWebsiteThemeId, WEBSITE_THEMES } from '@/types/theme';

interface Project {
    id: number;
    name: string;
    city: string;
    category: string;
    address: string | null;
    phone: string | null;
    description: string | null;
    links: string[] | null;
    status: string;
    theme_settings?: {
        theme?: string;
        user_customized?: boolean;
    } | null;
}

interface MissingField {
    key: string;
    label: string;
    importance: 'essential' | 'recommended' | 'optional';
    reason: string;
    step: number;
}

interface MissingAnalysis {
    missing_fields: MissingField[];
    missing_count: number;
    has_essential_missing: boolean;
    conflicts: any[];
    conflict_count: number;
    has_conflicts: boolean;
}

interface ReviewProps {
    project: Project;
    facts?: FactItem[];
    evidences?: EvidenceItem[];
    hasConflicts?: boolean;
    onboardingMode?: string;
    profileData?: Record<string, any>;
    missingAnalysis?: MissingAnalysis;
    assetInventory?: AssetInventory;
    researchBoundary?: ResearchBoundary;
    designHandoff?: Record<string, any>;
}

const FACT_GROUPS = [
    { key: 'identity', label: 'Business identity & description', types: ['identity', 'description'] },
    { key: 'offerings', label: 'Products, services & pricing', types: ['service', 'product', 'pricing'] },
    { key: 'contact', label: 'Contact & location', types: ['contact', 'location'] },
    { key: 'schedule', label: 'Operating hours & policies', types: ['schedule'] },
    { key: 'brand', label: 'Brand, audience & goals', types: ['brand', 'objective'] },
] as const;

const FILTER_TABS = [
    { key: 'all', label: 'All facts' },
    { key: 'needs_review', label: 'Pending review' },
    { key: 'conflicting', label: 'Conflicts' },
    { key: 'confirmed', label: 'Verified' },
    { key: 'owner_confirmed', label: 'Owner provided' },
    { key: 'uploaded_file', label: 'Uploaded files' },
    { key: 'external_research', label: 'External URLs' },
    { key: 'missing', label: 'Missing' },
] as const;

type FilterTabKey = (typeof FILTER_TABS)[number]['key'];

export default function Review({
    project,
    facts = [],
    evidences = [],
    onboardingMode = 'hybrid',
    missingAnalysis,
    assetInventory,
    researchBoundary,
}: ReviewProps) {
    const { flash } = usePage().props as {
        flash?: { success?: string; error?: string; warnings?: Array<{ source?: string; type?: string; message: string }> };
    };
    const intakeWarnings = Array.isArray(flash?.warnings) ? flash.warnings : [];

    const [activeTab, setActiveTab] = useState<FilterTabKey>('all');
    const [busyFactId, setBusyFactId] = useState<number | null>(null);
    const [isProceeding, setIsProceeding] = useState(false);
    const [selectedTheme, setSelectedTheme] = useState<PrimaryWebsiteThemeId>(
        normalizeThemeId(project.theme_settings?.theme || 'elegant-premium') as PrimaryWebsiteThemeId
    );
    const [themeCustomized, setThemeCustomized] = useState<boolean>(
        Boolean(project.theme_settings?.user_customized)
    );
    const [showAddForm, setShowAddForm] = useState(false);
    const [newFactType, setNewFactType] = useState('identity');
    const [newFactKey, setNewFactKey] = useState('');
    const [newFactValue, setNewFactValue] = useState('');
    const [addingFact, setAddingFact] = useState(false);
    const [activeDetailPanel, setActiveDetailPanel] = useState<'sources' | 'assets' | 'research' | 'theme'>('sources');

    const conflictingFacts = useMemo(() => facts.filter((f) => f.status === 'conflicting'), [facts]);
    const confirmedCount = useMemo(() => facts.filter((f) => f.status === 'confirmed').length, [facts]);
    const pendingCount = useMemo(() => facts.filter((f) => f.status === 'needs_review').length, [facts]);
    const missingFields = missingAnalysis?.missing_fields ?? [];

    const filteredFacts = useMemo(() => {
        return facts.filter((f) => {
            if (activeTab === 'all') return true;
            if (activeTab === 'needs_review' || activeTab === 'conflicting' || activeTab === 'confirmed') {
                return f.status === activeTab;
            }
            if (activeTab === 'owner_confirmed' || activeTab === 'uploaded_file' || activeTab === 'external_research') {
                return (f.provenance || 'owner_confirmed') === activeTab;
            }
            return false;
        });
    }, [facts, activeTab]);

    const handleUpdateFact = (
        factId: number,
        payload: { fact_value?: string; status?: 'confirmed' | 'needs_review' | 'rejected' }
    ) => {
        setBusyFactId(factId);
        router.patch(route('projects.facts.update', [project.id, factId]), payload, {
            preserveScroll: true,
            onFinish: () => setBusyFactId(null),
        });
    };

    const handleResolveConflict = (
        factId: number,
        action: 'confirm' | 'reject',
        editedValue?: string
    ) => {
        setBusyFactId(factId);
        router.post(
            route('projects.facts.resolve', [project.id, factId]),
            {
                action,
                edited_value: editedValue,
            },
            {
                preserveScroll: true,
                onFinish: () => setBusyFactId(null),
            }
        );
    };

    const handleAddFact = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newFactKey.trim() || !newFactValue.trim()) return;
        setAddingFact(true);
        router.post(
            route('projects.facts.store', project.id),
            {
                fact_type: newFactType,
                fact_key: newFactKey.trim(),
                fact_value: newFactValue.trim(),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setNewFactKey('');
                    setNewFactValue('');
                    setShowAddForm(false);
                },
                onFinish: () => setAddingFact(false),
            }
        );
    };

    const handleRemoveEvidence = (evidenceId: number, name: string) => {
        if (!confirm(`Remove "${name}" and any facts extracted solely from it?`)) return;
        router.delete(route('projects.evidences.destroy', [project.id, evidenceId]), {
            preserveScroll: true,
        });
    };

    const handleProceedToGeneration = () => {
        setIsProceeding(true);
        router.post(
            route('projects.confirm-facts', project.id),
            themeCustomized ? { theme: selectedTheme } : {},
            {
                onFinish: () => setIsProceeding(false),
            }
        );
    };

    const openManualFill = (field: MissingField) => {
        setNewFactType(
            field.key.includes('phone') || field.key.includes('email')
                ? 'contact'
                : field.key.includes('address')
                  ? 'location'
                  : field.key.includes('hour')
                    ? 'schedule'
                    : 'identity'
        );
        setNewFactKey(field.key);
        setNewFactValue('');
        setShowAddForm(true);
    };

    const getTabCount = (key: FilterTabKey): number => {
        if (key === 'all') return facts.length;
        if (key === 'missing') return missingFields.length;
        if (key === 'owner_confirmed' || key === 'uploaded_file' || key === 'external_research') {
            return facts.filter((f) => (f.provenance || 'owner_confirmed') === key).length;
        }
        return facts.filter((f) => f.status === key).length;
    };

    return (
        <AppLayout
            title={project.name}
            breadcrumb="Fact review"
            conflictCount={conflictingFacts.length}
        >
            <Head title={`Review facts — ${project.name} — KREVIORA`} />

            <div className="space-y-6">
                {/* Back & 3-stage workflow header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-app-border pb-4">
                    <div className="space-y-1">
                        <Link
                            href={route('projects.edit', project.id)}
                            className="inline-flex items-center gap-1.5 font-label text-[12.5px] font-medium text-app-secondary hover:text-app-primary"
                        >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
                            Edit business sources
                        </Link>
                        <h2 className="font-headline text-[24px] sm:text-[26px] leading-[32px] tracking-[-0.02em] font-bold text-app-primary">
                            Review &amp; confirm facts
                        </h2>
                        <p className="font-body text-[13.5px] text-app-secondary">
                            Verify facts from your inputs, files, and links. Edit, approve, reject, or add missing details before generating your site.
                        </p>
                    </div>

                    <ol className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0" aria-label="Website creation stages">
                        <li className="inline-flex items-center gap-1.5">
                            <span className="w-6 h-6 rounded-full bg-app-success-bg text-app-success border border-app-success/25 flex items-center justify-center font-mono text-[11px] font-bold">
                                ✓
                            </span>
                            <span className="font-label text-[12px] text-app-secondary">
                                <span className="sm:hidden">Sources</span>
                                <span className="hidden sm:inline">Business sources</span>
                            </span>
                        </li>
                        <span className="h-px w-3 sm:w-5 bg-app-border" aria-hidden="true" />
                        <li aria-current="step" className="inline-flex items-center gap-1.5">
                            <span className="w-6 h-6 rounded-full bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy flex items-center justify-center font-mono text-[11px] font-semibold">
                                2
                            </span>
                            <span className="font-label text-[12px] font-semibold text-app-primary">
                                <span className="sm:hidden">Review</span>
                                <span className="hidden sm:inline">Fact review</span>
                            </span>
                        </li>
                        <span className="h-px w-3 sm:w-5 bg-app-border" aria-hidden="true" />
                        <li className="inline-flex items-center gap-1.5">
                            <span className="w-6 h-6 rounded-full bg-app-surface border border-app-border text-app-muted flex items-center justify-center font-mono text-[11px] font-semibold">
                                3
                            </span>
                            <span className="font-label text-[12px] text-app-muted">
                                <span className="sm:hidden">Publish</span>
                                <span className="hidden sm:inline">Edit &amp; publish</span>
                            </span>
                        </li>
                    </ol>
                </div>

                {/* Flash feedback */}
                {flash?.success && (
                    <div role="status" className="rounded-lg border border-app-success/25 bg-app-success-bg px-4 py-2.5 font-body text-[12.5px] font-medium text-app-success">
                        {flash.success}
                    </div>
                )}

                {intakeWarnings.length > 0 && (
                    <div role="status" className="rounded-xl border border-app-warning/30 bg-app-warning-bg px-4 py-3.5 space-y-1">
                        <p className="font-label text-[13px] font-semibold text-app-warning flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">warning</span>
                            Some optional sources need attention
                        </p>
                        <ul className="list-disc list-inside space-y-0.5 font-body text-[12.5px] text-app-warning">
                            {intakeWarnings.map((w, i) => (
                                <li key={i}>{w.message}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Two-column workspace matching Stitch Screen 04 */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-8 flex flex-col gap-5 min-w-0">
                        {/* Side-by-side Conflict Resolution Banner */}
                        {conflictingFacts.length > 0 && (
                            <section className="rounded-xl border border-error/30 bg-error-container/40 p-5 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <span className="rounded-full bg-error-container border border-error/25 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-on-error-container">
                                            {conflictingFacts.length} conflict{conflictingFacts.length === 1 ? '' : 's'} to resolve
                                        </span>
                                        <h3 className="font-title text-[15px] font-semibold text-app-primary">
                                            Choose the accurate value
                                        </h3>
                                    </div>
                                    <span className="font-body text-[12px] text-app-secondary">
                                        Owner-confirmed facts are never overwritten silently.
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {conflictingFacts.map((cf) => (
                                        <div
                                            key={cf.id}
                                            className="rounded-lg border border-app-border bg-app-surface p-3.5 flex flex-col justify-between gap-3"
                                        >
                                            <div className="space-y-1">
                                                <span className="font-mono text-[10px] uppercase tracking-wider text-app-muted">
                                                    {formatFactKeyLabel(cf.key)}
                                                </span>
                                                <p className="font-label text-[13.5px] font-semibold text-app-primary break-words">
                                                    {cf.value}
                                                </p>
                                                <p className="font-mono text-[10.5px] text-app-secondary truncate">
                                                    {cf.source}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={busyFactId === cf.id}
                                                    onClick={() => handleResolveConflict(cf.id, 'confirm')}
                                                    className="flex-1 px-3 py-1.5 rounded-md bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[12px] font-semibold hover:bg-app-accent-hover disabled:opacity-50"
                                                >
                                                    Use this value
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyFactId === cf.id}
                                                    onClick={() => handleResolveConflict(cf.id, 'reject')}
                                                    className="px-3 py-1.5 rounded-md border border-app-border font-label text-[12px] text-app-secondary hover:text-error disabled:opacity-50"
                                                >
                                                    Dismiss
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Filter Tabs + Add Fact Trigger */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div
                                className="flex items-center gap-1.5 overflow-x-auto pb-1"
                                role="tablist"
                                aria-label="Filter facts"
                            >
                                {FILTER_TABS.map((tab) => {
                                    const active = activeTab === tab.key;
                                    const count = getTabCount(tab.key);
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            role="tab"
                                            aria-selected={active}
                                            onClick={() => setActiveTab(tab.key)}
                                            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-label text-[12px] font-medium transition-colors ${
                                                active
                                                    ? 'bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy border-app-accent'
                                                    : 'bg-app-surface text-app-secondary border-app-border hover:text-app-primary'
                                            }`}
                                        >
                                            <span>{tab.label}</span>
                                            <span className={`font-mono text-[10px] tabular-nums ${active ? 'opacity-80' : 'text-app-muted'}`}>
                                                {count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowAddForm((prev) => !prev)}
                                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-md border border-app-border bg-app-surface font-label text-[12.5px] font-semibold text-app-primary hover:bg-app-elevated transition-colors"
                            >
                                <span className="material-symbols-outlined text-[16px] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal" aria-hidden="true">
                                    {showAddForm ? 'close' : 'add'}
                                </span>
                                {showAddForm ? 'Cancel' : 'Add fact'}
                            </button>
                        </div>

                        {/* Inline Add Fact Form */}
                        {showAddForm && (
                            <form
                                onSubmit={handleAddFact}
                                className="rounded-xl border border-teal/40 bg-app-surface p-5 space-y-4"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="font-title text-[14.5px] font-semibold text-app-primary">
                                        Add verified business fact
                                    </h3>
                                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-teal-tint border border-teal/30 text-teal-ink">
                                        Owner provided
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label htmlFor="new-fact-type" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                            Section
                                        </label>
                                        <select
                                            id="new-fact-type"
                                            value={newFactType}
                                            onChange={(e) => setNewFactType(e.target.value)}
                                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                                        >
                                            <option value="identity">Business identity</option>
                                            <option value="description">Description / differentiator</option>
                                            <option value="service">Service / offering</option>
                                            <option value="product">Product</option>
                                            <option value="pricing">Pricing</option>
                                            <option value="contact">Contact</option>
                                            <option value="location">Location</option>
                                            <option value="schedule">Business hours</option>
                                            <option value="brand">Brand preference</option>
                                            <option value="objective">Website goal</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label htmlFor="new-fact-key" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                            Fact label
                                        </label>
                                        <input
                                            id="new-fact-key"
                                            type="text"
                                            required
                                            value={newFactKey}
                                            onChange={(e) => setNewFactKey(e.target.value)}
                                            placeholder="e.g. wholesale_minimum, parking, founding_story"
                                            className="w-full min-h-[40px] rounded-lg border border-app-border bg-app-surface px-3 font-body text-[13px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="new-fact-value" className="block font-label text-[12px] font-medium text-app-secondary mb-1">
                                        Fact value
                                    </label>
                                    <textarea
                                        id="new-fact-value"
                                        rows={2}
                                        required
                                        value={newFactValue}
                                        onChange={(e) => setNewFactValue(e.target.value)}
                                        placeholder="Enter accurate, verified information to include in your website profile."
                                        className="w-full rounded-lg border border-app-border bg-app-surface px-3 py-2 font-body text-[13.5px] text-app-primary placeholder:text-app-muted focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                                    />
                                </div>
                                <div className="flex justify-end gap-2">
                                    <button
                                        type="submit"
                                        disabled={addingFact}
                                        className="px-4 py-2 rounded-md bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[12.5px] font-semibold hover:bg-app-accent-hover disabled:opacity-50"
                                    >
                                        {addingFact ? 'Saving…' : 'Add & verify fact'}
                                    </button>
                                </div>
                            </form>
                        )}

                        {/* Missing Fields View */}
                        {activeTab === 'missing' ? (
                            <div className="rounded-xl border border-app-border bg-app-surface overflow-hidden">
                                <div className="px-5 py-4 border-b border-app-border">
                                    <h3 className="font-title text-[15px] font-semibold text-app-primary">
                                        Missing information
                                    </h3>
                                    <p className="font-body text-[12px] text-app-secondary">
                                        Items not found in your intake or sources. Add manually or leave omitted.
                                    </p>
                                </div>
                                {missingFields.length === 0 ? (
                                    <p className="px-5 py-8 text-center font-body text-[13px] text-app-secondary">
                                        No essential missing fields flagged.
                                    </p>
                                ) : (
                                    <ul className="divide-y divide-app-border">
                                        {missingFields.map((field) => (
                                            <li key={field.key} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-label text-[13px] font-semibold text-app-primary">
                                                            {field.label}
                                                        </span>
                                                        <span className="rounded-full border border-app-border bg-app-elevated px-2 py-0.5 font-mono text-[10px] uppercase text-app-secondary">
                                                            {field.importance}
                                                        </span>
                                                    </div>
                                                    <p className="font-body text-[12px] text-app-secondary">{field.reason}</p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => openManualFill(field)}
                                                    className="shrink-0 px-3 py-1.5 rounded-md border border-teal/40 bg-teal-tint font-label text-[12px] font-semibold text-teal-ink hover:bg-teal/20"
                                                >
                                                    Add manually
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        ) : (
                            /* Grouped Fact Cards */
                            <div className="space-y-4">
                                {FACT_GROUPS.map((group) => {
                                    const items = filteredFacts.filter((f) => (group.types as readonly string[]).includes(f.type));
                                    if (items.length === 0) return null;
                                    return (
                                        <section key={group.key} className="rounded-xl border border-app-border bg-app-surface overflow-hidden">
                                            <div className="px-5 py-3.5 border-b border-app-border flex items-center justify-between gap-2 bg-app-elevated/40">
                                                <h3 className="font-title text-[14.5px] font-semibold text-app-primary">
                                                    {group.label}
                                                </h3>
                                                <span className="font-mono text-[10.5px] text-app-muted tabular-nums">
                                                    {items.length} {items.length === 1 ? 'fact' : 'facts'}
                                                </span>
                                            </div>
                                            <div className="divide-y divide-app-border">
                                                {items.map((fact) => (
                                                    <FactCard
                                                        key={fact.id}
                                                        fact={fact}
                                                        busy={busyFactId === fact.id}
                                                        onUpdate={handleUpdateFact}
                                                        onResolveConflict={handleResolveConflict}
                                                    />
                                                ))}
                                            </div>
                                        </section>
                                    );
                                })}

                                {/* Any uncategorized facts */}
                                {(() => {
                                    const knownTypes: string[] = FACT_GROUPS.flatMap((g) => [...g.types]);
                                    const other = filteredFacts.filter((f) => !knownTypes.includes(f.type));
                                    if (other.length === 0) return null;
                                    return (
                                        <section className="rounded-xl border border-app-border bg-app-surface overflow-hidden">
                                            <div className="px-5 py-3.5 border-b border-app-border flex items-center justify-between bg-app-elevated/40">
                                                <h3 className="font-title text-[14.5px] font-semibold text-app-primary">
                                                    Additional facts
                                                </h3>
                                                <span className="font-mono text-[10.5px] text-app-muted">{other.length}</span>
                                            </div>
                                            <div className="divide-y divide-app-border">
                                                {other.map((fact) => (
                                                    <FactCard
                                                        key={fact.id}
                                                        fact={fact}
                                                        busy={busyFactId === fact.id}
                                                        onUpdate={handleUpdateFact}
                                                        onResolveConflict={handleResolveConflict}
                                                    />
                                                ))}
                                            </div>
                                        </section>
                                    );
                                })()}

                                {filteredFacts.length === 0 && (
                                    <div className="rounded-xl border border-dashed border-app-border bg-app-surface px-6 py-10 text-center space-y-2">
                                        <p className="font-title text-[15px] font-semibold text-app-primary">
                                            No facts match this filter
                                        </p>
                                        <p className="font-body text-[12.5px] text-app-secondary">
                                            Switch tabs or click &ldquo;Add fact&rdquo; to enter verified details manually.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Progressive Disclosure Intelligence Panels */}
                        <div className="space-y-3 pt-2">
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" role="tablist" aria-label="Intelligence details">
                                {[
                                    { key: 'sources', label: `Sources (${evidences.length})` },
                                    { key: 'assets', label: `Assets (${assetInventory?.total_assets ?? 0})` },
                                    { key: 'research', label: `Research boundary (${researchBoundary?.sources.length ?? 0})` },
                                    { key: 'theme', label: 'Theme preference' },
                                ].map((t) => (
                                    <button
                                        key={t.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={activeDetailPanel === t.key}
                                        onClick={() => setActiveDetailPanel(t.key as any)}
                                        className={`shrink-0 px-3 py-1.5 rounded-md border font-label text-[12px] font-medium transition-colors ${
                                            activeDetailPanel === t.key
                                                ? 'bg-app-surface border-teal text-app-primary font-semibold'
                                                : 'bg-transparent border-transparent text-app-secondary hover:text-app-primary hover:bg-app-surface'
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>

                            {activeDetailPanel === 'sources' && (
                                <div className="rounded-xl border border-app-border bg-app-surface overflow-hidden">
                                    {evidences.length === 0 ? (
                                        <p className="px-5 py-8 text-center font-body text-[13px] text-app-secondary">
                                            No uploaded files or external URLs attached. Facts are sourced from direct owner input.
                                        </p>
                                    ) : (
                                        <ul className="divide-y divide-app-border">
                                            {evidences.map((ev) => (
                                                <li key={ev.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <p className="font-label text-[13px] font-medium text-app-primary truncate">
                                                            {ev.file_name}
                                                        </p>
                                                        <p className="font-mono text-[10.5px] text-app-secondary truncate">
                                                            {ev.file_type.toUpperCase()} · {ev.status}
                                                            {ev.source_url ? ` · ${ev.source_url}` : ''}
                                                            {ev.note ? ` · ${ev.note}` : ''}
                                                        </p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveEvidence(ev.id, ev.file_name)}
                                                        className="px-2.5 py-1 rounded-md border border-app-border font-label text-[11.5px] text-app-secondary hover:text-error hover:border-error/30 shrink-0"
                                                    >
                                                        Remove
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )}

                            {activeDetailPanel === 'assets' && assetInventory && (
                                <AssetInventoryPanel inventory={assetInventory} />
                            )}

                            {activeDetailPanel === 'research' && researchBoundary && (
                                <ResearchBoundaryPanel boundary={researchBoundary} />
                            )}

                            {activeDetailPanel === 'theme' && (
                                <div className="rounded-xl border border-app-border bg-app-surface p-5 space-y-3">
                                    <p className="font-body text-[12.5px] text-app-secondary">
                                        Select a canonical website theme to lock in before synthesis. You can still adjust it later in the editor.
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                                        {CANONICAL_THEME_IDS.map((id) => {
                                            const t = WEBSITE_THEMES[id];
                                            const active = selectedTheme === id;
                                            return (
                                                <button
                                                    key={id}
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedTheme(id);
                                                        setThemeCustomized(true);
                                                    }}
                                                    className={`text-left rounded-lg border p-3 transition-all ${
                                                        active
                                                            ? 'border-teal ring-1 ring-teal/35 bg-teal-tint/40'
                                                            : 'border-app-border bg-app-surface hover:bg-app-elevated'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                                        <span className="font-label text-[12.5px] font-semibold text-app-primary truncate">
                                                            {t.name}
                                                        </span>
                                                        <span
                                                            className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                                                            style={{ backgroundColor: t.accentPrimary }}
                                                        />
                                                    </div>
                                                    <p className="font-body text-[11px] text-app-secondary line-clamp-1">{t.tagline}</p>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Sticky Readiness Rail */}
                    <aside className="lg:col-span-4 lg:sticky lg:top-[96px] rounded-xl border border-app-border bg-app-surface p-5 space-y-5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)]">
                        <div className="space-y-1">
                            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-teal-ink [[data-theme=midnight-pro]_&]:text-teal">
                                Fact readiness
                            </p>
                            <div className="flex items-baseline justify-between gap-2">
                                <h3 className="font-title text-[16px] font-semibold text-app-primary">
                                    Review summary
                                </h3>
                                <span className="font-mono text-[12px] font-semibold text-app-primary tabular-nums">
                                    {confirmedCount} / {facts.length}
                                </span>
                            </div>
                            <p className="font-body text-[12.5px] leading-[18px] text-app-secondary">
                                {conflictingFacts.length > 0
                                    ? `Resolve ${conflictingFacts.length} conflict${conflictingFacts.length === 1 ? '' : 's'} for the cleanest website.`
                                    : pendingCount > 0
                                      ? `${pendingCount} fact${pendingCount === 1 ? '' : 's'} pending review.`
                                      : 'Verified facts are ready for website synthesis.'}
                            </p>
                        </div>

                        <dl className="divide-y divide-app-border border-y border-app-border font-mono text-[11.5px]">
                            <div className="py-2.5 flex items-center justify-between">
                                <dt className="text-app-secondary font-label text-[12.5px]">Verified</dt>
                                <dd className="text-app-success font-semibold tabular-nums">{confirmedCount}</dd>
                            </div>
                            <div className="py-2.5 flex items-center justify-between">
                                <dt className="text-app-secondary font-label text-[12.5px]">Pending review</dt>
                                <dd className="text-app-warning font-semibold tabular-nums">{pendingCount}</dd>
                            </div>
                            <div className="py-2.5 flex items-center justify-between">
                                <dt className="text-app-secondary font-label text-[12.5px]">Conflicts</dt>
                                <dd className={`${conflictingFacts.length > 0 ? 'text-error font-semibold' : 'text-app-muted'} tabular-nums`}>
                                    {conflictingFacts.length}
                                </dd>
                            </div>
                            <div className="py-2.5 flex items-center justify-between">
                                <dt className="text-app-secondary font-label text-[12.5px]">Missing fields</dt>
                                <dd className="text-app-secondary tabular-nums">{missingFields.length}</dd>
                            </div>
                            <div className="py-2.5 flex items-center justify-between">
                                <dt className="text-app-secondary font-label text-[12.5px]">Mode</dt>
                                <dd className="text-app-primary capitalize">{String(onboardingMode).replace(/_/g, ' ')}</dd>
                            </div>
                            <div className="py-2.5 flex items-center justify-between gap-2">
                                <dt className="text-app-secondary font-label text-[12.5px]">Theme</dt>
                                <dd className="text-app-primary font-label font-medium truncate">
                                    {WEBSITE_THEMES[selectedTheme]?.name || 'Noble Reserve'}
                                </dd>
                            </div>
                        </dl>

                        <div className="space-y-2.5">
                            <button
                                type="button"
                                disabled={isProceeding}
                                onClick={handleProceedToGeneration}
                                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-app-accent text-app-accent-text [[data-theme=midnight-pro]_&]:text-deep-navy font-label text-[13.5px] font-semibold hover:bg-app-accent-hover transition-colors disabled:opacity-50"
                            >
                                <span>{isProceeding ? 'Preparing handoff…' : 'Generate my website'}</span>
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                            </button>
                            <Link
                                href={route('projects.edit', project.id)}
                                className="w-full inline-flex items-center justify-center min-h-[40px] px-4 rounded-lg border border-app-border bg-app-surface font-label text-[13px] font-medium text-app-primary hover:bg-app-elevated transition-colors"
                            >
                                Back to sources
                            </Link>
                        </div>

                        {evidences.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                                <p className="font-mono text-[10px] uppercase tracking-wider text-app-muted">
                                    Active sources ({evidences.length})
                                </p>
                                <ul className="space-y-1 font-mono text-[11px] text-app-secondary">
                                    {evidences.slice(0, 4).map((e) => (
                                        <li key={e.id} className="truncate">· {e.file_name}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </aside>
                </div>
            </div>
        </AppLayout>
    );
}
