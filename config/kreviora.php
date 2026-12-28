<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Public Website Hosting & URL Strategy
    |--------------------------------------------------------------------------
    | By default on low-cost single-origin infrastructure without wildcard DNS,
    | published sites are served under /sites/{slug}. When wildcard DNS and
    | reverse-proxy routing are configured, set KREVIORA_SUBDOMAIN_ROUTING=true
    | and configure KREVIORA_PUBLIC_DOMAIN.
    */
    'public_base_domain' => env('KREVIORA_PUBLIC_DOMAIN'),
    'subdomain_routing_enabled' => (bool) env('KREVIORA_SUBDOMAIN_ROUTING', false),

    /*
    |--------------------------------------------------------------------------
    | Custom Domain Infrastructure Configuration
    |--------------------------------------------------------------------------
    | Values rendered to business owners for DNS setup. Left null when
    | custom-domain reverse proxy infrastructure is not provisioned.
    */
    'dns_cname_target' => env('KREVIORA_DNS_CNAME_TARGET'),
    'dns_a_record' => env('KREVIORA_DNS_A_RECORD'),
    'custom_domain_ssl_managed' => (bool) env('KREVIORA_CUSTOM_DOMAIN_SSL_MANAGED', false),

    /*
    |--------------------------------------------------------------------------
    | Reserved Website & Page Slugs
    |--------------------------------------------------------------------------
    */
    'reserved_slugs' => [
        'admin',
        'api',
        'app',
        'assets',
        'auth',
        'billing',
        'blog',
        'checkout',
        'dashboard',
        'docs',
        'images',
        'login',
        'logout',
        'mail',
        'password',
        'profile',
        'projects',
        'razorpay',
        'register',
        'robots',
        'settings',
        'site',
        'sites',
        'sitemap',
        'smtp',
        'storage',
        'up',
        'webhooks',
        'www',
    ],
];
