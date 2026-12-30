<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CreditReservation extends Model
{
    protected $fillable = [
        'credit_account_id',
        'workspace_id',
        'actor_user_id',
        'business_project_id',
        'operation_type',
        'credits_reserved',
        'included_reserved',
        'purchased_reserved',
        'lot_allocations',
        'status',
        'idempotency_key',
        'reserve_transaction_id',
        'settlement_transaction_id',
        'metadata',
        'expires_at',
        'settled_at',
        'released_at',
    ];

    protected $casts = [
        'credits_reserved' => 'integer',
        'included_reserved' => 'integer',
        'purchased_reserved' => 'integer',
        'lot_allocations' => 'array',
        'metadata' => 'array',
        'expires_at' => 'datetime',
        'settled_at' => 'datetime',
        'released_at' => 'datetime',
    ];

    public function account(): BelongsTo
    {
        return $this->belongsTo(CreditAccount::class, 'credit_account_id');
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_user_id');
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(BusinessProject::class, 'business_project_id');
    }
}
