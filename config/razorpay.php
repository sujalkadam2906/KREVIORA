<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Razorpay Operating Mode (TEST MODE ONLY IN SCREEN 08)
    |--------------------------------------------------------------------------
    | Live mode is explicitly blocked in this milestone. Setting RAZORPAY_MODE
    | to anything other than "test" fails closed without making provider calls.
    */
    'mode' => strtolower((string) env('RAZORPAY_MODE', 'test')),
    'allow_live_mode' => false,

    'key_id' => env('RAZORPAY_KEY_ID'),
    'key_secret' => env('RAZORPAY_KEY_SECRET'),
    'webhook_secret' => env('RAZORPAY_WEBHOOK_SECRET'),

    'api_base_url' => rtrim((string) env('RAZORPAY_API_BASE_URL', 'https://api.razorpay.com/v1'), '/'),
    'currency' => 'INR',
    'timeout' => (int) env('RAZORPAY_TIMEOUT', 15),
    'retry_times' => (int) env('RAZORPAY_RETRY_TIMES', 1),

    /*
    |--------------------------------------------------------------------------
    | Provider Plan ID Mapping (Razorpay Dashboard -> Local Env)
    |--------------------------------------------------------------------------
    | Never hardcode fake plan IDs. Missing plan IDs render an honest
    | "Test checkout not configured" state while keeping billing usable.
    */
    'plan_ids' => [
        'pro' => [
            'monthly' => env('RAZORPAY_PLAN_INDIVIDUAL_MONTHLY'),
            'annual' => env('RAZORPAY_PLAN_INDIVIDUAL_ANNUAL'),
        ],
        'agency' => [
            'monthly' => env('RAZORPAY_PLAN_AGENCY_MONTHLY'),
            'annual' => env('RAZORPAY_PLAN_AGENCY_ANNUAL'),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Default Total Billing Cycles for Subscriptions
    |--------------------------------------------------------------------------
    */
    'total_count' => [
        'monthly' => 120, // 10 years max recurring window
        'annual' => 10,
    ],

    /*
    |--------------------------------------------------------------------------
    | Supported Webhook Event Set (Verified against Razorpay Docs)
    |--------------------------------------------------------------------------
    */
    'webhook_events' => [
        'payment.authorized',
        'payment.captured',
        'payment.failed',
        'order.paid',
        'refund.created',
        'refund.processed',
        'subscription.authenticated',
        'subscription.activated',
        'subscription.charged',
        'subscription.pending',
        'subscription.halted',
        'subscription.cancelled',
        'subscription.paused',
        'subscription.resumed',
        'subscription.completed',
        'subscription.updated',
    ],
];
