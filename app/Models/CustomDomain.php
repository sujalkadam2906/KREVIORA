<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomDomain extends Model
{
    protected $fillable = [
        'business_project_id',
        'domain',
        'verification_token',
        'status',
        'is_primary',
        'ssl_status',
        'dns_checked_at',
        'verified_at',
        'expires_at',
        'last_error',
    ];

    protected $casts = [
        'is_primary' => 'boolean',
        'dns_checked_at' => 'datetime',
        'verified_at' => 'datetime',
        'expires_at' => 'datetime',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(BusinessProject::class, 'business_project_id');
    }
}
