<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CreditAccount extends Model
{
    protected $fillable = [
        'workspace_id',
        'available_credits',
        'purchased_credits',
        'reserved_credits',
        'last_renewed_period_start',
    ];

    protected $casts = [
        'available_credits' => 'integer',
        'purchased_credits' => 'integer',
        'reserved_credits' => 'integer',
        'last_renewed_period_start' => 'datetime',
    ];

    public function totalAvailableCredits(): int
    {
        return max(0, $this->available_credits) + max(0, $this->purchased_credits);
    }

    public function lots(): HasMany
    {
        return $this->hasMany(CreditLot::class)->orderBy('expires_at')->orderBy('id');
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(CreditTransaction::class)->latest('id');
    }

    public function reservations(): HasMany
    {
        return $this->hasMany(CreditReservation::class)->latest('id');
    }
}
