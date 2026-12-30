<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UsageRecord extends Model
{
    protected $fillable = [
        'workspace_id',
        'user_id',
        'business_project_id',
        'credit_reservation_id',
        'credit_transaction_id',
        'operation_type',
        'units',
        'credits_charged',
        'status',
        'idempotency_key',
        'metadata',
    ];

    protected $casts = [
        'units' => 'integer',
        'credits_charged' => 'integer',
        'metadata' => 'array',
    ];

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(BusinessProject::class, 'business_project_id');
    }

    public function reservation(): BelongsTo
    {
        return $this->belongsTo(CreditReservation::class, 'credit_reservation_id');
    }
}
