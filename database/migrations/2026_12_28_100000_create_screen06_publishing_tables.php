<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $hasPublishedSnapshot = Schema::hasColumn('business_projects', 'published_snapshot');
        $hasPreviousSnapshot = Schema::hasColumn('business_projects', 'previous_published_snapshot');
        $hasPublishedAt = Schema::hasColumn('business_projects', 'published_at');
        $hasDefaultSeo = Schema::hasColumn('business_projects', 'default_seo');

        if (!$hasPublishedSnapshot || !$hasPreviousSnapshot || !$hasPublishedAt || !$hasDefaultSeo) {
            Schema::table('business_projects', function (Blueprint $table) use (
                $hasPublishedSnapshot,
                $hasPreviousSnapshot,
                $hasPublishedAt,
                $hasDefaultSeo
            ) {
                if (!$hasPublishedSnapshot) {
                    $table->json('published_snapshot')->nullable()->after('sections_data');
                }
                if (!$hasPreviousSnapshot) {
                    $table->json('previous_published_snapshot')->nullable()->after('published_snapshot');
                }
                if (!$hasPublishedAt) {
                    $table->timestamp('published_at')->nullable()->after('previous_published_snapshot');
                }
                if (!$hasDefaultSeo) {
                    $table->json('default_seo')->nullable()->after('published_at');
                }
            });
        }

        if (!Schema::hasTable('site_pages')) {
            Schema::create('site_pages', function (Blueprint $table) {
                $table->id();
                $table->foreignId('business_project_id')->constrained('business_projects')->cascadeOnDelete();
                $table->string('title', 120);
                $table->string('slug', 120);
                $table->string('page_type', 40)->default('custom');
                $table->json('sections');
                $table->json('section_overrides')->nullable();
                $table->boolean('show_in_nav')->default(true);
                $table->boolean('is_published')->default(true);
                $table->integer('sort_order')->default(0);
                $table->string('seo_title', 180)->nullable();
                $table->text('seo_description')->nullable();
                $table->string('og_image_url', 500)->nullable();
                $table->boolean('robots_index')->default(true);
                $table->timestamps();

                $table->unique(['business_project_id', 'slug']);
                $table->index(['business_project_id', 'sort_order']);
            });
        }

        if (!Schema::hasTable('project_slug_redirects')) {
            Schema::create('project_slug_redirects', function (Blueprint $table) {
                $table->id();
                $table->foreignId('business_project_id')->constrained('business_projects')->cascadeOnDelete();
                $table->string('old_slug', 150)->unique();
                $table->string('new_slug', 150);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('custom_domains')) {
            Schema::create('custom_domains', function (Blueprint $table) {
                $table->id();
                $table->foreignId('business_project_id')->constrained('business_projects')->cascadeOnDelete();
                $table->string('domain', 253)->unique();
                $table->string('verification_token', 120);
                $table->string('status', 40)->default('pending_verification');
                $table->boolean('is_primary')->default(false);
                $table->string('ssl_status', 40)->default('not_configured');
                $table->timestamp('dns_checked_at')->nullable();
                $table->timestamp('verified_at')->nullable();
                $table->timestamp('expires_at')->nullable();
                $table->string('last_error', 500)->nullable();
                $table->timestamps();

                $table->index(['business_project_id', 'status']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('custom_domains');
        Schema::dropIfExists('project_slug_redirects');
        Schema::dropIfExists('site_pages');

        Schema::table('business_projects', function (Blueprint $table) {
            $table->dropColumn([
                'published_snapshot',
                'previous_published_snapshot',
                'published_at',
                'default_seo',
            ]);
        });
    }
};
