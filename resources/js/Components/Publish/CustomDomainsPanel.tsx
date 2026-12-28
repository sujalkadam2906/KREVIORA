import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { CustomDomainRecord, PlatformConfig } from './types';

interface CustomDomainsPanelProps {
    projectId: number;
    domains: CustomDomainRecord[];
    fallbackPathUrl: string;
    platformConfig: PlatformConfig;
    domainErrors?: Record<string, string>;
}

export default function CustomDomainsPanel({
    projectId,
    domains,
    fallbackPathUrl,
    platformConfig,
    domainErrors = {},
}: CustomDomainsPanelProps) {
    const [newDomain, setNewDomain] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleAddDomain = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newDomain.trim()) return;
        setSubmitting(true);
        router.post(
            route('projects.domains.store', projectId),
            { domain: newDomain.trim() },
            {
                preserveScroll: true,
                onSuccess: () => setNewDomain(''),
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const handleVerify = (domainId: number) => {
        router.post(route('projects.domains.verify', [projectId, domainId]), {}, { preserveScroll: true });
    };

    const handleSetPrimary = (domainId: number) => {
        router.post(route('projects.domains.primary', [projectId, domainId]), {}, { preserveScroll: true });
    };

    const handleRemove = (domain: CustomDomainRecord) => {
        if (!confirm(`Remove custom domain "${domain.domain}"? Your hosted URL will keep working.`)) return;
        router.delete(route('projects.domains.destroy', [projectId, domain.id]), { preserveScroll: true });
    };

    return (
        <div className="space-y-5">
            {/* Hosted Fallback & Hosting Info */}
            <div className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-heading text-base font-bold text-app-primary">
                        Platform URL &amp; Custom Domains
                    </h3>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Always active
                    </span>
                </div>
                <p className="text-xs text-app-secondary leading-relaxed">
                    Your website always remains reachable via its hosted address{' '}
                    <span className="font-mono text-app-primary">{fallbackPathUrl}</span>
                    {platformConfig.subdomain_routing_enabled && platformConfig.public_base_domain
                        ? ` and platform subdomain *.${platformConfig.public_base_domain}`
                        : ''}.
                </p>

                {!platformConfig.custom_domain_ssl_managed && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-[11.5px] text-amber-900">
                        <strong>Custom domain TLS note:</strong> Automatic SSL certificate provisioning requires reverse-proxy / DNS configuration on your hosting environment. Domain ownership verification works independently without altering your hosted URL.
                    </div>
                )}
            </div>

            {/* Add Custom Domain */}
            <form
                onSubmit={handleAddDomain}
                className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-3"
            >
                <label className="block text-xs font-semibold text-app-primary">
                    Connect a domain you already own
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                    <input
                        type="text"
                        value={newDomain}
                        onChange={(e) => setNewDomain(e.target.value)}
                        placeholder="e.g. www.yourbusiness.com"
                        className="flex-1 min-h-[40px] rounded-lg border border-app-border bg-app-elevated px-3 font-mono text-xs text-app-primary"
                    />
                    <button
                        type="submit"
                        disabled={submitting || !newDomain.trim()}
                        className="min-h-[40px] px-5 rounded-lg bg-deep-navy text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                    >
                        {submitting ? 'Adding…' : 'Add domain'}
                    </button>
                </div>
                {(domainErrors.domain || domainErrors.domain_verify) && (
                    <p className="text-xs text-red-600">
                        {domainErrors.domain || domainErrors.domain_verify}
                    </p>
                )}
            </form>

            {/* Registered Domains List */}
            {domains.length > 0 && (
                <div className="space-y-4">
                    {domains.map((dom) => (
                        <div
                            key={dom.id}
                            className="rounded-xl border border-app-border bg-app-surface p-5 sm:p-6 space-y-4"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <span className="font-mono text-sm font-bold text-app-primary">
                                        {dom.domain}
                                    </span>
                                    <span
                                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                                            dom.status === 'verified'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : dom.status === 'failed'
                                                  ? 'bg-red-50 text-red-700 border-red-200'
                                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                                        }`}
                                    >
                                        {dom.status === 'verified'
                                            ? 'DNS Verified'
                                            : dom.status === 'failed'
                                              ? 'Verification Failed'
                                              : 'Pending Verification'}
                                    </span>
                                    {dom.is_primary && (
                                        <span className="text-[10.5px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-teal-tint text-teal-ink border border-teal/30">
                                            Primary
                                        </span>
                                    )}
                                    <span className="text-[11px] font-mono text-app-muted">
                                        SSL: {dom.ssl_status.replace(/_/g, ' ')}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleVerify(dom.id)}
                                        className="px-3 py-1.5 rounded-lg bg-app-accent text-app-accent-text text-xs font-semibold hover:opacity-90"
                                    >
                                        Verify DNS
                                    </button>
                                    {dom.status === 'verified' && !dom.is_primary && (
                                        <button
                                            type="button"
                                            onClick={() => handleSetPrimary(dom.id)}
                                            className="px-3 py-1.5 rounded-lg border border-app-border bg-app-elevated text-xs font-medium text-app-primary"
                                        >
                                            Set primary
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => handleRemove(dom)}
                                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50"
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>

                            {dom.last_error && (
                                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                                    {dom.last_error}
                                </p>
                            )}

                            {/* DNS Records Table */}
                            <div className="overflow-x-auto rounded-lg border border-app-border">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-app-elevated text-[10.5px] font-mono uppercase tracking-wider text-app-muted">
                                        <tr>
                                            <th className="px-3 py-2">Purpose</th>
                                            <th className="px-3 py-2">Type</th>
                                            <th className="px-3 py-2">Host</th>
                                            <th className="px-3 py-2">Value</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-app-border">
                                        {dom.records.map((rec, i) => (
                                            <tr key={i}>
                                                <td className="px-3 py-2 text-app-secondary">{rec.purpose}</td>
                                                <td className="px-3 py-2 font-mono font-semibold">{rec.type}</td>
                                                <td className="px-3 py-2 font-mono break-all">{rec.host}</td>
                                                <td className="px-3 py-2 font-mono break-all text-app-primary">{rec.value}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex flex-wrap gap-4 text-[11px] text-app-muted">
                                {dom.dns_checked_at && <span>Last checked: {dom.dns_checked_at}</span>}
                                {dom.expires_at && dom.status !== 'verified' && (
                                    <span>Verification expires: {dom.expires_at}</span>
                                )}
                                {dom.verified_at && <span>Verified on: {dom.verified_at}</span>}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
