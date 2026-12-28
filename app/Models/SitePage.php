<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SitePage extends Model
{
    use HasFactory;

    protected $fillable = [
        'business_project_id',
        'title',
        'slug',
        'page_type',
        'sections',
        'section_overrides',
        'show_in_nav',
        'is_published',
        'sort_order',
        'seo_title',
        'seo_description',
        'og_image_url',
        'robots_index',
    ];

    protected $casts = [
        'sections' => 'array',
        'section_overrides' => 'array',
        'show_in_nav' => 'boolean',
        'is_published' => 'boolean',
        'sort_order' => 'integer',
        'robots_index' => 'boolean',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(BusinessProject::class, 'business_project_id');
    }
}
