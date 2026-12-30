<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WebhookEvent extends Model
{
    public const STATUS_RECEIVED = 'received';
    public const STATUS_PROCESSING = 'processing';
    public const STATUS_PROCESSED = 'processed';
    public const STATUS_DUPLICATE = 'ignored_duplicate';
    public const STATUS_FAILED = 'failed';

    protected $fillable = [
        'provider',
        'event_id',
        'event_type',
        'provider_entity_id',
        'signature_valid',
        'processing_status',
        'attempts',
        'payload_sanitized',
        'error_message',
        'received_at',
        'processed_at',
    ];

    protected $casts = [
        'signature_valid' => 'boolean',
        'attempts' => 'integer',
        'payload_sanitized' => 'array',
        'received_at' => 'datetime',
        'processed_at' => 'datetime',
    ];
}
