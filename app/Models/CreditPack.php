<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CreditPack extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'description',
        'credits',
        'price_paise',
        'currency',
        'expiry_months',
        'is_active',
        'is_test_only',
        'is_purchasable',
        'sort_order',
    ];

    protected $casts = [
        'credits' => 'integer',
        'price_paise' => 'integer',
        'expiry_months' => 'integer',
        'is_active' => 'boolean',
        'is_test_only' => 'boolean',
        'is_purchasable' => 'boolean',
        'sort_order' => 'integer',
    ];
}
