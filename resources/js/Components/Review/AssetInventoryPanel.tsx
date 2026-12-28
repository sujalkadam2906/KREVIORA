import React from 'react';
import { AssetInventory } from './types';

function formatBytes(bytes?: number | null): string {
    if (!bytes || bytes <= 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AssetInventoryPanel({ inventory }: { inventory: AssetInventory }) {
    return (
        <div className="rounded-xl border border-app-border bg-app-surface overflow-hidden">
            <div className="px-5 py-4 border-b border-app-border flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 className="font-title text-[15px] font-semibold text-app-primary">
                        Asset intelligence inventory
                    </h3>
                    <p className="font-body text-[12px] text-app-secondary">
                        Exact SHA-256 duplicate checks and metadata suitability. Perceptual duplicate detection is not enabled.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                    <span className="rounded-full border border-app-border bg-app-elevated px-2.5 py-0.5 text-app-secondary">
                        {inventory.total_assets} total
                    </span>
                    {inventory.exact_duplicate_count > 0 && (
                        <span className="rounded-full border border-app-warning/30 bg-app-warning-bg px-2.5 py-0.5 text-app-warning">
                            {inventory.exact_duplicate_count} exact hash dupes
                        </span>
                    )}
                    {inventory.low_quality_or_unusable_count > 0 && (
                        <span className="rounded-full border border-error/25 bg-error-container px-2.5 py-0.5 text-on-error-container">
                            {inventory.low_quality_or_unusable_count} unusable
                        </span>
                    )}
                </div>
            </div>

            {inventory.items.length === 0 ? (
                <p className="px-5 py-8 text-center font-body text-[13px] text-app-secondary">
                    No uploaded assets recorded yet. Add PDFs or photos from Business sources to populate asset metadata.
                </p>
            ) : (
                <ul className="divide-y divide-app-border">
                    {inventory.items.map((item) => (
                        <li key={item.asset_id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-app-elevated border border-app-border text-app-muted">
                                        {item.asset_id}
                                    </span>
                                    <span className="font-label text-[13px] font-medium text-app-primary truncate">
                                        {item.file_name}
                                    </span>
                                    {item.exact_duplicate && (
                                        <span className="rounded-full bg-app-warning-bg border border-app-warning/30 px-2 py-0.5 font-mono text-[10px] text-app-warning">
                                            Exact SHA-256 duplicate
                                        </span>
                                    )}
                                    {!item.is_usable && (
                                        <span className="rounded-full bg-error-container border border-error/25 px-2 py-0.5 font-mono text-[10px] text-on-error-container">
                                            Low quality / unusable
                                        </span>
                                    )}
                                </div>
                                <p className="font-mono text-[10.5px] text-app-secondary">
                                    {item.file_type.toUpperCase()} · {formatBytes(item.file_size)}
                                    {item.dimensions ? ` · ${item.dimensions.width}×${item.dimensions.height}` : ''}
                                    {item.classification.category ? ` · ${item.classification.category}` : ''}
                                    {` · origin: ${item.source.origin}`}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                {item.section_suitability.length > 0 ? (
                                    item.section_suitability.map((sec) => (
                                        <span
                                            key={sec}
                                            className="rounded-full bg-teal-tint border border-teal/25 px-2 py-0.5 font-mono text-[10px] text-teal-ink"
                                        >
                                            {sec.replace(/_/g, ' ')}
                                        </span>
                                    ))
                                ) : (
                                    <span className="font-mono text-[10px] text-app-muted">Excluded from layout</span>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
