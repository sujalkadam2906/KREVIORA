<?php

namespace App\Services;

use App\Models\BusinessProject;
use App\Models\CustomDomain;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DomainManagementService
{
    /**
     * Validate and normalize an incoming domain string cleanly.
     * Rejects URLs, paths, ports, IP addresses, localhost, internal TLDs, and platform hostnames.
     *
     * @return array{valid: bool, domain: string, error: ?string}
     */
    public function validateHostname(string $raw): array
    {
        $clean = strtolower(trim($raw));
        $clean = (string) preg_replace('#^https?://#i', '', $clean);
        $clean = trim(explode('/', $clean)[0]);
        $clean = trim(explode(':', $clean)[0]);
        $clean = rtrim($clean, '.');

        if ($clean === '' || strlen($clean) > 253 || !str_contains($clean, '.')) {
            return ['valid' => false, 'domain' => $clean, 'error' => 'Enter a valid hostname such as example.com or studio.example.com.'];
        }

        if (filter_var($clean, FILTER_VALIDATE_IP) !== false) {
            return ['valid' => false, 'domain' => $clean, 'error' => 'Raw IP addresses cannot be registered as custom domains.'];
        }

        if (filter_var($clean, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME) === false) {
            return ['valid' => false, 'domain' => $clean, 'error' => 'Domain contains invalid characters.'];
        }

        if (preg_match('/^(localhost|.*\.localhost|.*\.local|.*\.internal|.*\.invalid|.*\.lan|.*\.home)$/i', $clean)) {
            return ['valid' => false, 'domain' => $clean, 'error' => 'Local or internal hostnames are not permitted.'];
        }

        $platformBase = strtolower((string) config('kreviora.public_base_domain', ''));
        $appHost = strtolower((string) (parse_url((string) config('app.url'), PHP_URL_HOST) ?: ''));
        if ($clean === $platformBase || ($appHost !== '' && $clean === $appHost)) {
            return ['valid' => false, 'domain' => $clean, 'error' => 'Platform hostnames cannot be claimed as a custom domain.'];
        }

        return ['valid' => true, 'domain' => $clean, 'error' => null];
    }

    public function addDomain(BusinessProject $project, string $rawDomain): CustomDomain
    {
        $check = $this->validateHostname($rawDomain);
        if (!$check['valid']) {
            throw new \InvalidArgumentException($check['error'] ?: 'Invalid domain name.');
        }

        $hostname = $check['domain'];

        $existing = CustomDomain::where('domain', $hostname)->first();
        if ($existing) {
            if ($existing->business_project_id === $project->id) {
                throw new \InvalidArgumentException('This domain is already added to your website.');
            }
            throw new \InvalidArgumentException('This domain is already claimed by another website.');
        }

        $hasAny = $project->customDomains()->exists();

        return CustomDomain::create([
            'business_project_id' => $project->id,
            'domain' => $hostname,
            'verification_token' => 'kreviora-verify-' . Str::random(24),
            'status' => 'pending_verification',
            'is_primary' => !$hasAny,
            'ssl_status' => 'not_configured',
            'expires_at' => now()->addDays(7),
        ]);
    }

    /**
     * Verify domain TXT ownership record cleanly using DNS lookup (or injectable test resolver).
     */
    public function verifyDomain(CustomDomain $domain, ?callable $txtResolver = null): CustomDomain
    {
        if ($domain->expires_at && $domain->expires_at->isPast() && $domain->status !== 'verified') {
            $domain->update([
                'status' => 'failed',
                'dns_checked_at' => now(),
                'last_error' => 'Verification window expired. Generate or re-add the domain to obtain a fresh TXT token.',
            ]);
            return $domain->fresh();
        }

        $txtHost = "_kreviora-verification.{$domain->domain}";
        $expectedValue = $domain->verification_token;

        $records = $txtResolver
            ? (array) $txtResolver($txtHost, $domain->domain)
            : $this->lookupTxtRecords($txtHost, $domain->domain);

        $matched = collect($records)->contains(fn ($r) => is_string($r) && trim($r) === $expectedValue);

        if ($matched) {
            $sslManaged = (bool) config('kreviora.custom_domain_ssl_managed', false);
            $domain->update([
                'status' => 'verified',
                'verified_at' => now(),
                'dns_checked_at' => now(),
                'ssl_status' => $sslManaged ? 'active' : 'requires_proxy_tls',
                'last_error' => null,
            ]);
        } else {
            $domain->update([
                'status' => 'failed',
                'dns_checked_at' => now(),
                'ssl_status' => 'not_configured',
                'last_error' => "TXT record on {$txtHost} matching '{$expectedValue}' was not found.",
            ]);
        }

        return $domain->fresh();
    }

    public function setPrimaryDomain(BusinessProject $project, CustomDomain $domain): CustomDomain
    {
        if ($domain->business_project_id !== $project->id) {
            abort(403);
        }
        if ($domain->status !== 'verified') {
            throw new \InvalidArgumentException('Verify domain DNS ownership before setting it as your primary address.');
        }

        DB::transaction(function () use ($project, $domain) {
            $project->customDomains()->update(['is_primary' => false]);
            $domain->is_primary = true;
            $domain->save();
        });

        return $domain->fresh();
    }

    /**
     * Build environment-driven DNS instructions without fabricating DNS records.
     */
    public function serializeDomain(CustomDomain $domain): array
    {
        $parts = explode('.', $domain->domain);
        $isApex = count($parts) === 2;
        $cnameTarget = config('kreviora.dns_cname_target');
        $aRecord = config('kreviora.dns_a_record');

        $records = [
            [
                'purpose' => 'Ownership Verification',
                'type' => 'TXT',
                'host' => "_kreviora-verification.{$domain->domain}",
                'value' => $domain->verification_token,
            ],
        ];

        if ($isApex) {
            $records[] = [
                'purpose' => 'Root Domain Routing',
                'type' => 'A',
                'host' => '@',
                'value' => $aRecord ?: 'Not configured — set KREVIORA_DNS_A_RECORD for custom-domain hosting',
                'configured' => !empty($aRecord),
            ];
        } else {
            $records[] = [
                'purpose' => 'Subdomain Routing',
                'type' => 'CNAME',
                'host' => $parts[0],
                'value' => $cnameTarget ?: 'Not configured — set KREVIORA_DNS_CNAME_TARGET for custom-domain hosting',
                'configured' => !empty($cnameTarget),
            ];
        }

        return [
            'id' => $domain->id,
            'domain' => $domain->domain,
            'verification_token' => $domain->verification_token,
            'status' => $domain->status,
            'is_primary' => (bool) $domain->is_primary,
            'ssl_status' => $domain->ssl_status,
            'dns_checked_at' => $domain->dns_checked_at?->diffForHumans(),
            'verified_at' => $domain->verified_at?->toDateTimeString(),
            'expires_at' => $domain->expires_at?->toDateString(),
            'last_error' => $domain->last_error,
            'records' => $records,
        ];
    }

    /**
     * Resolve incoming HTTP Host header strictly against verified active custom domains.
     */
    public function resolveVerifiedProjectByHost(string $host): ?BusinessProject
    {
        $cleanHost = strtolower(trim(explode(':', $host)[0]));
        if ($cleanHost === '') {
            return null;
        }

        $record = CustomDomain::where('domain', $cleanHost)
            ->where('status', 'verified')
            ->with('project')
            ->first();

        if (!$record || !$record->project || !$record->project->is_published) {
            return null;
        }

        return $record->project;
    }

    /**
     * Safe native DNS TXT query across both verification subdomain and apex domain.
     */
    protected function lookupTxtRecords(string $txtHost, string $apexHost): array
    {
        $values = [];
        foreach ([$txtHost, $apexHost] as $lookupHost) {
            $records = @dns_get_record($lookupHost, DNS_TXT);
            if (is_array($records)) {
                foreach ($records as $rec) {
                    if (!empty($rec['txt']) && is_string($rec['txt'])) {
                        $values[] = $rec['txt'];
                    }
                }
            }
        }

        return $values;
    }
}
