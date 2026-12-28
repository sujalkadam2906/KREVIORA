import React, { useRef } from 'react';
import { useScrubbedStory } from '@/Components/Marketing/motionHooks';

interface StoryStep {
    num: string;
    title: string;
    shortTitle: string;
    description: string;
    detailLabel: string;
    detailValue: string;
    icon: string;
    metaTag: string;
}

const STORY_STEPS: StoryStep[] = [
    {
        num: '01',
        title: 'Share your business sources.',
        shortTitle: 'Sources',
        description:
            'Upload brochures, menus, PDFs, spreadsheets, or photos—or paste your existing website URL. No blank-canvas prompting required.',
        detailLabel: 'Accepted inputs',
        detailValue: 'PDF · DOCX · CSV · Images · URLs',
        icon: 'upload_file',
        metaTag: 'intake.pipeline',
    },
    {
        num: '02',
        title: 'Verify facts and resolve conflicts.',
        shortTitle: 'Verify',
        description:
            'KREVIORA extracts business identity, services, locations, and hours with source citations. Disagreements across files are flagged for review before generation.',
        detailLabel: 'Integrity safeguard',
        detailValue: 'Source citations · Conflict review · Fact guard',
        icon: 'fact_check',
        metaTag: 'fact.review',
    },
    {
        num: '03',
        title: 'Create a creative blueprint.',
        shortTitle: 'Direction',
        description:
            'A Creative Direction Engine evaluates your niche, conversion goal, and available media to select theme, hero composition, offerings layout, and section order.',
        detailLabel: 'Blueprint decisions',
        detailValue: 'Theme · Hero · Offerings · Story · Gallery · CTA',
        icon: 'auto_awesome_mosaic',
        metaTag: 'blueprint.schema',
    },
    {
        num: '04',
        title: 'Generate a distinctive website.',
        shortTitle: 'Generate',
        description:
            'Composable section renderers translate your blueprint into a tailored layout. A bakery, interior studio, and manufacturer never share the same template.',
        detailLabel: 'Render isolation',
        detailValue: '7 independent themes · .public-site-root',
        icon: 'web',
        metaTag: 'layout.compose',
    },
    {
        num: '05',
        title: 'Customise, preview, and publish.',
        shortTitle: 'Publish',
        description:
            'Refine copy inline, swap images, lock your chosen theme across regenerations, verify desktop/tablet/mobile previews, and publish to your public link.',
        detailLabel: 'Owner control',
        detailValue: 'Theme lock · Responsive QA · /sites/{slug}',
        icon: 'public',
        metaTag: 'publish.live',
    },
];

function ScrubbedSceneDeck({ mobileStageIdx }: { mobileStageIdx?: number }) {
    const isStaticMobile = typeof mobileStageIdx === 'number';
    const stageStyle = (idx: number): React.CSSProperties => {
        if (isStaticMobile) {
            const active = mobileStageIdx === idx;
            return {
                opacity: active ? 1 : 0,
                transform: active
                    ? 'translate3d(0, 0, 0) scale(1)'
                    : idx < mobileStageIdx
                      ? 'translate3d(-18px, 0, 0) scale(0.97)'
                      : 'translate3d(18px, 0, 0) scale(0.97)',
                pointerEvents: active ? 'auto' : 'none',
                transition: 'opacity 320ms cubic-bezier(0.22,1,0.36,1), transform 360ms cubic-bezier(0.22,1,0.36,1)',
            };
        }
        return {
            opacity: `var(--s${idx}-opacity, ${idx === 0 ? 1 : 0})` as unknown as number,
            transform: `translate3d(0, var(--s${idx}-y, 0px), 0) scale(var(--s${idx}-scale, 1))`,
            pointerEvents: 'none',
        };
    };

    const localVar = (idx: number) =>
        isStaticMobile ? (mobileStageIdx === idx ? '1' : '0') : `var(--s${idx}-local, 0)`;

    return (
        <div className="relative h-[405px] sm:h-[365px] lg:h-[390px] w-full overflow-hidden bg-light-surface-container-low">
            {/* Stage 01 — Animated Document Intake (files glide smoothly into dropzone) */}
            <div style={stageStyle(0)} className="absolute inset-0 p-5 sm:p-7 flex flex-col justify-center gap-4 will-change-transform">
                <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-teal/50 bg-white p-5 text-center space-y-2 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.12)]">
                    <div className="kreviora-scan-line pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-teal/15 to-transparent" />
                    <span className="mx-auto w-11 h-11 rounded-full bg-teal-tint border border-teal/35 flex items-center justify-center text-teal-ink">
                        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">cloud_upload</span>
                    </span>
                    <p className="font-title text-[15px] font-semibold text-deep-navy">Drop business materials or paste a URL</p>
                    <p className="font-mono text-[11px] text-light-on-surface-variant">PDF · DOCX · CSV · XLSX · PNG · JPG · URL</p>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                    {[
                        { icon: 'picture_as_pdf', name: 'Brochure.pdf', note: 'Text + photos', tx: '-26px', ty: '18px' },
                        { icon: 'table_chart', name: 'Menu_List.csv', note: 'Items + prices', tx: '0px', ty: '26px' },
                        { icon: 'language', name: 'site.example', note: 'Public URL', tx: '26px', ty: '18px' },
                    ].map((file) => (
                        <div
                            key={file.name}
                            style={{
                                transform: isStaticMobile
                                    ? 'translate3d(0,0,0)'
                                    : `translate3d(calc((1 - ${localVar(0)}) * ${file.tx}), calc((1 - ${localVar(0)}) * ${file.ty}), 0)`,
                            }}
                            className="rounded-lg border border-light-outline-variant bg-white p-3 shadow-sm flex flex-col sm:flex-row items-start gap-2 will-change-transform"
                        >
                            <span className="material-symbols-outlined text-[18px] text-teal-ink shrink-0" aria-hidden="true">{file.icon}</span>
                            <div className="min-w-0">
                                <p className="font-mono text-[10px] sm:text-[11px] font-medium text-deep-navy truncate">{file.name}</p>
                                <p className="font-body text-[10px] sm:text-[11px] text-light-on-surface-variant hidden sm:block">{file.note}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Stage 02 — Fact Verification & Conflict Fan-Out */}
            <div style={stageStyle(1)} className="absolute inset-0 p-5 sm:p-7 flex flex-col justify-center gap-3.5 will-change-transform">
                <div
                    style={{
                        transform: isStaticMobile
                            ? 'translate3d(0,0,0)'
                            : `translate3d(0, calc((1 - ${localVar(1)}) * -14px), 0)`,
                    }}
                    className="rounded-lg border border-light-outline-variant bg-white p-3.5 flex items-center justify-between gap-3 shadow-sm will-change-transform"
                >
                    <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-light-on-surface-variant">Identity · Brochure.pdf</p>
                        <p className="font-title text-[14px] font-semibold text-deep-navy mt-0.5 truncate">Verified name &amp; category</p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px] font-semibold shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                        Confirmed
                    </span>
                </div>

                <div className="rounded-lg border border-warning/40 bg-warning-container/45 p-4 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[18px] text-warning" aria-hidden="true">warning</span>
                            <span className="font-title text-[13px] font-semibold text-on-warning-container">Hours conflict flagged</span>
                        </div>
                        <span className="font-mono text-[10px] text-on-warning-container">Owner selects</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div
                            style={{
                                transform: isStaticMobile
                                    ? 'translate3d(0,0,0)'
                                    : `translate3d(calc((1 - ${localVar(1)}) * -22px), 0, 0)`,
                            }}
                            className="rounded-md border-2 border-deep-navy bg-white p-3 shadow-sm will-change-transform"
                        >
                            <p className="font-mono text-[10px] text-teal-ink font-medium">Source A · Brochure.pdf</p>
                            <p className="font-body text-[12px] font-semibold text-deep-navy mt-0.5">Mon–Sat, 8:00 AM – 6:00 PM</p>
                        </div>
                        <div
                            style={{
                                transform: isStaticMobile
                                    ? 'translate3d(0,0,0)'
                                    : `translate3d(calc((1 - ${localVar(1)}) * 22px), 0, 0)`,
                            }}
                            className="rounded-md border border-light-outline-variant bg-white/80 p-3 will-change-transform"
                        >
                            <p className="font-mono text-[10px] text-light-on-surface-variant">Source B · Legacy URL</p>
                            <p className="font-body text-[12px] text-light-on-surface-variant mt-0.5">Mon–Fri, 9:00 AM – 5:00 PM</p>
                        </div>
                    </div>
                </div>

                <div
                    style={{
                        transform: isStaticMobile
                            ? 'translate3d(0,0,0)'
                            : `translate3d(0, calc((1 - ${localVar(1)}) * 14px), 0)`,
                    }}
                    className="rounded-lg border border-teal/35 bg-teal-tint px-4 py-2.5 flex items-center justify-between gap-3 will-change-transform"
                >
                    <span className="font-body text-[12px] font-medium text-deep-navy">Unsupported claims without evidence</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-teal-ink shrink-0">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">shield</span>
                        Blocked
                    </span>
                </div>
            </div>

            {/* Stage 03 — SVG Blueprint Routing (connector lines draw with scroll progress) */}
            <div style={stageStyle(2)} className="absolute inset-0 p-5 sm:p-7 flex flex-col justify-center gap-3 will-change-transform">
                <div className="mx-auto rounded-lg border border-deep-navy bg-deep-navy text-white px-5 py-2.5 text-center shadow-[0_14px_30px_-10px_rgba(15,23,42,0.3)] relative z-10">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-mint">Creative Direction Engine</p>
                    <p className="font-title text-[13px] font-semibold">Business Profile → Design Blueprint</p>
                </div>

                {/* Animated SVG Branch Connectors */}
                <svg className="w-full h-12 shrink-0 -my-1" viewBox="0 0 600 54" fill="none" preserveAspectRatio="none" aria-hidden="true">
                    {[60, 180, 300, 420, 540].map((targetX, i) => (
                        <path
                            key={targetX}
                            d={`M 300 0 C 300 28, ${targetX} 24, ${targetX} 54`}
                            pathLength={1}
                            stroke={i % 2 === 0 ? '#22C1B5' : '#0F172A'}
                            strokeOpacity={i % 2 === 0 ? '0.85' : '0.35'}
                            strokeWidth="2"
                            strokeDasharray="1"
                            style={{
                                strokeDashoffset: isStaticMobile ? 0 : 'var(--s2-draw, 1)',
                            }}
                        />
                    ))}
                </svg>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {[
                        { label: 'Theme', value: 'industrial-precision', dy: '14px' },
                        { label: 'Hero', value: 'minimal-b2b', dy: '22px' },
                        { label: 'Offerings', value: 'spec-table', dy: '14px' },
                        { label: 'Story', value: 'timeline-stats', dy: '28px' },
                        { label: 'Gallery', value: 'clean-grid', dy: '22px' },
                        { label: 'CTA', value: 'Request a Quote', dy: '28px' },
                    ].map((node) => (
                        <div
                            key={node.label}
                            style={{
                                transform: isStaticMobile
                                    ? 'translate3d(0,0,0)'
                                    : `translate3d(0, calc((1 - ${localVar(2)}) * ${node.dy}), 0)`,
                            }}
                            className="rounded-lg border border-light-outline-variant bg-white p-3 shadow-sm space-y-1 will-change-transform"
                        >
                            <p className="font-label text-[10px] uppercase tracking-wider font-medium text-teal-ink">{node.label}</p>
                            <p className="font-mono text-[11px] font-medium text-deep-navy truncate">{node.value}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Stage 04 — Fan-Out Composable Wireframes */}
            <div style={stageStyle(3)} className="absolute inset-0 p-5 sm:p-7 flex flex-col justify-center gap-4 will-change-transform">
                <p className="font-mono text-[11px] text-light-on-surface-variant text-center">
                    Same engine · Three completely distinct structures
                </p>
                <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-center">
                    {/* Bakery */}
                    <div
                        style={{
                            transform: isStaticMobile
                                ? 'rotate(-1deg)'
                                : `translate3d(calc((1 - ${localVar(3)}) * 40px), 0, 0) rotate(calc((1 - ${localVar(3)}) * -4deg - 1deg))`,
                        }}
                        className="rounded-lg border border-light-outline-variant bg-white p-2.5 sm:p-3 space-y-2 shadow-[0_14px_30px_-14px_rgba(15,23,42,0.18)] will-change-transform"
                    >
                        <div className="flex items-center justify-between gap-1">
                            <span className="font-label text-[10px] sm:text-[11px] font-semibold text-deep-navy truncate">Bakery</span>
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-600/80 shrink-0" aria-hidden="true" />
                        </div>
                        <div className="space-y-1.5 rounded border border-light-outline-variant bg-[#FAF7F2] p-2">
                            <div className="h-2 w-3/5 mx-auto rounded-sm bg-slate-800/80" />
                            <div className="h-12 rounded-sm bg-amber-200/75" />
                            <div className="grid grid-cols-2 gap-1">
                                <div className="h-5 rounded-sm bg-white border border-amber-200" />
                                <div className="h-5 rounded-sm bg-white border border-amber-200" />
                            </div>
                        </div>
                        <p className="font-mono text-[9px] sm:text-[10px] text-light-on-surface-variant truncate">showcase · menu</p>
                    </div>

                    {/* Studio (elevated center) */}
                    <div
                        style={{
                            transform: isStaticMobile
                                ? 'translate3d(0, -4px, 0)'
                                : `translate3d(0, calc(${localVar(3)} * -8px), 0) scale(calc(0.97 + ${localVar(3)} * 0.035))`,
                        }}
                        className="relative z-10 rounded-lg border-2 border-deep-navy bg-white p-2.5 sm:p-3 space-y-2 shadow-[0_20px_40px_-16px_rgba(15,23,42,0.28)] will-change-transform"
                    >
                        <div className="flex items-center justify-between gap-1">
                            <span className="font-label text-[10px] sm:text-[11px] font-semibold text-deep-navy truncate">Studio</span>
                            <span className="w-2.5 h-2.5 rounded-full bg-teal shrink-0" aria-hidden="true" />
                        </div>
                        <div className="space-y-1.5 rounded border border-light-outline-variant bg-[#F6F4EF] p-2">
                            <div className="h-14 rounded-sm bg-slate-800 p-2 flex flex-col justify-end gap-1">
                                <div className="h-2 w-3/4 rounded-sm bg-white/90" />
                                <div className="h-1.5 w-1/3 rounded-sm bg-mint" />
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                                <div className="h-6 rounded-sm bg-stone-300/75" />
                                <div className="h-6 rounded-sm bg-stone-300/75" />
                                <div className="h-6 rounded-sm bg-stone-300/75" />
                            </div>
                        </div>
                        <p className="font-mono text-[9px] sm:text-[10px] text-teal-ink truncate">full-bleed · cards</p>
                    </div>

                    {/* Industrial */}
                    <div
                        style={{
                            transform: isStaticMobile
                                ? 'rotate(1deg)'
                                : `translate3d(calc((1 - ${localVar(3)}) * -40px), 0, 0) rotate(calc((1 - ${localVar(3)}) * 4deg + 1deg))`,
                        }}
                        className="rounded-lg border border-light-outline-variant bg-white p-2.5 sm:p-3 space-y-2 shadow-[0_14px_30px_-14px_rgba(15,23,42,0.18)] will-change-transform"
                    >
                        <div className="flex items-center justify-between gap-1">
                            <span className="font-label text-[10px] sm:text-[11px] font-semibold text-deep-navy truncate">Industrial</span>
                            <span className="w-2.5 h-2.5 rounded-full bg-orange-600/80 shrink-0" aria-hidden="true" />
                        </div>
                        <div className="space-y-1.5 rounded border border-light-outline-variant bg-[#F1F3F5] p-2">
                            <div className="grid grid-cols-3 gap-1 items-center">
                                <div className="col-span-2 space-y-1">
                                    <div className="h-2 w-5/6 rounded-sm bg-slate-900/85" />
                                    <div className="h-1.5 w-2/3 rounded-sm bg-slate-400/60" />
                                </div>
                                <div className="h-8 rounded-sm bg-white border border-slate-300" />
                            </div>
                            <div className="space-y-1">
                                <div className="h-3 rounded-sm bg-white border border-slate-300" />
                                <div className="h-3 rounded-sm bg-white border border-slate-300" />
                            </div>
                        </div>
                        <p className="font-mono text-[9px] sm:text-[10px] text-light-on-surface-variant truncate">b2b · spec-table</p>
                    </div>
                </div>
            </div>

            {/* Stage 05 — Responsive Fan-Out & Publish Live */}
            <div style={stageStyle(4)} className="absolute inset-0 p-5 sm:p-7 flex flex-col justify-center gap-4 will-change-transform">
                <div className="flex items-end justify-center gap-3 sm:gap-5 pt-2">
                    {/* Desktop */}
                    <div
                        style={{
                            transform: isStaticMobile
                                ? 'translate3d(0,0,0)'
                                : `translate3d(calc((1 - ${localVar(4)}) * 32px), 0, 0)`,
                        }}
                        className="w-44 sm:w-52 h-32 rounded-lg border-2 border-deep-navy/20 bg-white p-2 flex flex-col gap-1.5 shadow-lg will-change-transform"
                    >
                        <div className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                            <span className="h-1.5 flex-1 rounded-full bg-light-surface-dim ml-1" />
                        </div>
                        <div className="flex-1 rounded bg-light-surface-container-low border border-light-outline-variant p-2 space-y-1.5">
                            <div className="h-2.5 w-2/3 rounded-sm bg-deep-navy/80" />
                            <div className="h-2 w-full rounded-sm bg-teal/35" />
                            <div className="grid grid-cols-3 gap-1 pt-1">
                                <div className="h-6 rounded-sm bg-white border border-light-outline-variant" />
                                <div className="h-6 rounded-sm bg-white border border-light-outline-variant" />
                                <div className="h-6 rounded-sm bg-white border border-light-outline-variant" />
                            </div>
                        </div>
                        <span className="font-mono text-[9px] text-center text-light-on-surface-variant">1440px desktop</span>
                    </div>

                    {/* Tablet */}
                    <div
                        style={{
                            transform: isStaticMobile
                                ? 'translate3d(0,0,0)'
                                : `translate3d(0, calc(${localVar(4)} * -8px), 0)`,
                        }}
                        className="w-24 sm:w-28 h-32 rounded-lg border-2 border-deep-navy/20 bg-white p-2 flex flex-col gap-1.5 shadow-lg will-change-transform"
                    >
                        <div className="flex-1 rounded bg-light-surface-container-low border border-light-outline-variant p-1.5 space-y-1">
                            <div className="h-2 w-4/5 rounded-sm bg-deep-navy/80" />
                            <div className="h-8 rounded-sm bg-teal/20" />
                            <div className="grid grid-cols-2 gap-1">
                                <div className="h-5 rounded-sm bg-white border border-light-outline-variant" />
                                <div className="h-5 rounded-sm bg-white border border-light-outline-variant" />
                            </div>
                        </div>
                        <span className="font-mono text-[9px] text-center text-light-on-surface-variant">768px</span>
                    </div>

                    {/* Mobile */}
                    <div
                        style={{
                            transform: isStaticMobile
                                ? 'translate3d(0,0,0)'
                                : `translate3d(calc((1 - ${localVar(4)}) * -32px), 0, 0)`,
                        }}
                        className="w-16 h-28 rounded-xl border-2 border-deep-navy bg-white p-1.5 flex flex-col gap-1 shadow-xl will-change-transform"
                    >
                        <div className="w-6 h-1 mx-auto rounded-full bg-deep-navy/20" />
                        <div className="flex-1 rounded bg-light-surface-container-low border border-light-outline-variant p-1 space-y-1">
                            <div className="h-1.5 w-full rounded-sm bg-deep-navy/80" />
                            <div className="h-6 rounded-sm bg-mint/45" />
                            <div className="h-3 rounded-sm bg-white border border-light-outline-variant" />
                        </div>
                        <span className="font-mono text-[8px] text-center text-light-on-surface-variant">390px</span>
                    </div>
                </div>

                {/* Publish Bar */}
                <div
                    style={{
                        transform: isStaticMobile
                            ? 'translate3d(0,0,0)'
                            : `translate3d(0, calc((1 - ${localVar(4)}) * 16px), 0)`,
                    }}
                    className="mx-auto w-full max-w-md rounded-lg border border-deep-navy bg-deep-navy text-white px-4 py-3 flex items-center justify-between gap-3 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.35)] will-change-transform"
                >
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="kreviora-pulse-dot w-2 h-2 rounded-full bg-mint shrink-0" aria-hidden="true" />
                        <span className="font-mono text-[12px] text-white truncate">/sites/your-business</span>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal/20 border border-mint/40 font-mono text-[10px] text-mint shrink-0">
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">lock</span>
                        Theme locked
                    </span>
                </div>
            </div>
        </div>
    );
}

export default function ScrollStorySection() {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const { activeIndex, setActiveIndex, scrollToStage } = useScrubbedStory(
        wrapperRef,
        stageRef,
        STORY_STEPS.length,
        68,
    );
    const activeStep = STORY_STEPS[activeIndex];

    return (
        <section id="how-it-works" className="scroll-mt-20 bg-light-surface-dim border-b border-light-outline-variant">
            {/* Desktop Sticky Scrubbed Workflow Runway (no overflow:hidden on ancestor!) */}
            <div ref={wrapperRef} className="hidden lg:block relative min-h-[340vh]">
                <div
                    ref={stageRef}
                    className="sticky top-[68px] min-h-[calc(100vh-68px)] flex items-center py-8"
                >
                    <div className="max-w-[1280px] mx-auto px-3xl w-full grid grid-cols-12 gap-12 items-center">
                        {/* Left Narrative Column + Continuous Scrubbed Vertical Rail */}
                        <div className="col-span-5 flex flex-col gap-5">
                            <div className="space-y-2">
                                <span className="font-label text-label-md font-medium text-teal-ink">How KREVIORA works</span>
                                <h2 className="font-display text-display-md font-bold text-deep-navy leading-tight text-balance">
                                    Scroll through the creative workflow.
                                </h2>
                            </div>

                            {/* Continuous Scrubbed Horizontal Rail */}
                            <div className="relative h-1.5 w-full rounded-full bg-light-outline-variant/80 overflow-hidden">
                                <div
                                    style={{
                                        transform: 'scaleX(var(--story-p, 0.08))',
                                        transformOrigin: 'left center',
                                    }}
                                    className="h-full w-full bg-gradient-to-r from-deep-navy via-teal-ink to-teal will-change-transform"
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                {STORY_STEPS.map((step, idx) => {
                                    const isActive = idx === activeIndex;
                                    return (
                                        <button
                                            key={step.num}
                                            type="button"
                                            onClick={() => scrollToStage(idx)}
                                            className={`text-left rounded-lg border p-3.5 transition-all duration-300 ${
                                                isActive
                                                    ? 'bg-light-surface border-deep-navy/20 shadow-[0_12px_28px_-12px_rgba(15,23,42,0.14)] translate-x-1'
                                                    : 'bg-transparent border-transparent opacity-60 hover:opacity-95 hover:bg-light-surface/60'
                                            }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                <span
                                                    className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 mt-0.5 transition-colors duration-200 ${
                                                        isActive
                                                            ? 'bg-deep-navy text-mint'
                                                            : 'bg-light-outline-variant/80 text-light-on-surface-variant'
                                                    }`}
                                                >
                                                    {step.num}
                                                </span>
                                                <div className="min-w-0">
                                                    <h3 className="font-title text-[15px] font-semibold text-deep-navy">
                                                        {step.title}
                                                    </h3>
                                                    <div className="kreviora-accordion-panel" data-open={isActive}>
                                                        <div className="kreviora-accordion-inner">
                                                            <p className="mt-1.5 font-body text-body-sm text-light-on-surface-variant leading-relaxed">
                                                                {step.description}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Right Anchored Layered Transformation Stage */}
                        <div className="col-span-7">
                            <div className="rounded-xl border border-light-outline-variant bg-light-surface overflow-hidden shadow-[0_28px_64px_-22px_rgba(15,23,42,0.18)]">
                                <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-light-outline-variant bg-light-surface">
                                    <div className="flex items-center gap-3">
                                        <span className="w-10 h-10 rounded-lg bg-teal-tint border border-teal/30 flex items-center justify-center text-teal-ink shrink-0">
                                            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                                {activeStep.icon}
                                            </span>
                                        </span>
                                        <div>
                                            <p className="font-mono text-[11px] uppercase tracking-wider text-teal-ink">
                                                Stage {activeStep.num} · {activeStep.shortTitle}
                                            </p>
                                            <p className="font-title text-title-md font-semibold text-deep-navy">
                                                {activeStep.title}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-light-surface-container border border-light-outline-variant text-light-on-surface-variant shrink-0">
                                        {activeStep.metaTag}
                                    </span>
                                </div>

                                <ScrubbedSceneDeck />

                                <div className="px-6 py-4 border-t border-light-outline-variant bg-light-surface flex items-center justify-between gap-4">
                                    <div>
                                        <p className="font-label text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                                            {activeStep.detailLabel}
                                        </p>
                                        <p className="font-mono text-[12px] text-deep-navy mt-0.5">
                                            {activeStep.detailValue}
                                        </p>
                                    </div>
                                    <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums shrink-0">
                                        {activeStep.num} / 05
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tablet & Mobile Interactive Story Stepper (animated cross-fade + progress bar) */}
            <div className="lg:hidden max-w-[1280px] mx-auto px-5 sm:px-md py-16 space-y-5">
                <div className="space-y-2">
                    <span className="font-label text-label-md font-medium text-teal-ink">How KREVIORA works</span>
                    <h2 className="font-display text-display-md-mobile sm:text-display-md font-bold text-deep-navy">
                        Five connected stages from files to a live website.
                    </h2>
                </div>

                {/* Progress Bar */}
                <div className="h-1 w-full rounded-full bg-light-outline-variant overflow-hidden">
                    <div
                        style={{
                            transform: `scaleX(${(activeIndex + 1) / STORY_STEPS.length})`,
                            transformOrigin: 'left center',
                        }}
                        className="h-full w-full bg-gradient-to-r from-deep-navy via-teal-ink to-teal transition-transform duration-300"
                    />
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1">
                    {STORY_STEPS.map((step, idx) => (
                        <button
                            key={step.num}
                            type="button"
                            onClick={() => setActiveIndex(idx)}
                            className={`shrink-0 px-3 py-1.5 rounded-full font-mono text-[11px] border transition-all duration-200 ${
                                idx === activeIndex
                                    ? 'bg-deep-navy text-mint border-deep-navy shadow-sm'
                                    : 'bg-light-surface text-light-on-surface-variant border-light-outline-variant'
                            }`}
                        >
                            {step.num} · {step.shortTitle}
                        </button>
                    ))}
                </div>

                <div className="rounded-xl border border-light-outline-variant bg-light-surface overflow-hidden shadow-[0_14px_34px_-16px_rgba(15,23,42,0.14)]">
                    <div className="p-5 space-y-1.5 border-b border-light-outline-variant">
                        <p className="font-mono text-[11px] text-teal-ink">{activeStep.metaTag}</p>
                        <h3 className="font-title text-title-lg font-semibold text-deep-navy">{activeStep.title}</h3>
                        <p className="font-body text-body-md text-light-on-surface-variant">{activeStep.description}</p>
                    </div>
                    <ScrubbedSceneDeck mobileStageIdx={activeIndex} />
                    <div className="px-5 py-3.5 border-t border-light-outline-variant bg-light-surface flex items-center justify-between gap-3">
                        <p className="font-mono text-[11px] text-teal-ink truncate">{activeStep.detailValue}</p>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                                disabled={activeIndex === 0}
                                className="w-8 h-8 rounded border border-light-outline-variant flex items-center justify-center text-deep-navy disabled:opacity-35"
                                aria-label="Previous stage"
                            >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveIndex((i) => Math.min(STORY_STEPS.length - 1, i + 1))}
                                disabled={activeIndex === STORY_STEPS.length - 1}
                                className="w-8 h-8 rounded border border-light-outline-variant flex items-center justify-center text-deep-navy disabled:opacity-35"
                                aria-label="Next stage"
                            >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
