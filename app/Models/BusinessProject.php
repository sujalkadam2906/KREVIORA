<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BusinessProject extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'workspace_id',
        'name',
        'city',
        'category',
        'address',
        'phone',
        'description',
        'links',
        'status',
        'kind',
        'onboarding_mode',
        'slug',
        'is_published',
        'theme_settings',
        'sections_data',
        'published_snapshot',
        'previous_published_snapshot',
        'published_at',
        'default_seo',
        'profile_data',
    ];

    protected $casts = [
        'links' => 'array',
        'theme_settings' => 'array',
        'sections_data' => 'array',
        'published_snapshot' => 'array',
        'previous_published_snapshot' => 'array',
        'published_at' => 'datetime',
        'default_seo' => 'array',
        'profile_data' => 'array',
        'is_published' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function evidences(): HasMany
    {
        return $this->hasMany(BusinessEvidence::class, 'business_project_id');
    }

    public function facts(): HasMany
    {
        return $this->hasMany(BusinessFact::class, 'business_project_id');
    }

    public function pages(): HasMany
    {
        return $this->hasMany(SitePage::class, 'business_project_id')->orderBy('sort_order')->orderBy('id');
    }

    public function slugRedirects(): HasMany
    {
        return $this->hasMany(ProjectSlugRedirect::class, 'business_project_id');
    }

    public function customDomains(): HasMany
    {
        return $this->hasMany(CustomDomain::class, 'business_project_id')->orderByDesc('is_primary')->orderBy('id');
    }
}
