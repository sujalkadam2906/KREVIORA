<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('workspaces')) {
            Schema::create('workspaces', function (Blueprint $table) {
                $table->id();
                $table->string('name', 120);
                $table->string('slug', 140)->unique();
                $table->string('type', 20)->default('personal'); // personal | agency
                $table->foreignId('owner_user_id')->constrained('users')->restrictOnDelete();
                $table->timestamps();

                $table->index(['owner_user_id', 'type']);
            });
        }

        if (!Schema::hasTable('workspace_members')) {
            Schema::create('workspace_members', function (Blueprint $table) {
                $table->id();
                $table->foreignId('workspace_id')->constrained('workspaces')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('role', 20)->default('editor'); // owner | admin | editor | viewer
                $table->timestamp('joined_at')->nullable();
                $table->timestamps();

                $table->unique(['workspace_id', 'user_id']);
                $table->index(['user_id', 'role']);
            });
        }

        if (!Schema::hasTable('plans')) {
            Schema::create('plans', function (Blueprint $table) {
                $table->id();
                $table->string('code', 50)->unique();
                $table->string('name', 80);
                $table->text('description')->nullable();
                $table->string('billing_interval', 20)->default('monthly');
                $table->integer('price_paise')->nullable(); // null = unpriced / TBD
                $table->string('currency', 3)->default('INR');
                $table->integer('monthly_credits')->nullable(); // null = TBD
                $table->integer('project_limit')->nullable(); // null = unlimited
                $table->boolean('rollover_enabled')->default(false);
                $table->json('entitlements');
                $table->boolean('is_active')->default(true);
                $table->boolean('is_purchasable')->default(false);
                $table->boolean('is_commercial_finalized')->default(false);
                $table->integer('sort_order')->default(0);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('subscriptions')) {
            Schema::create('subscriptions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('workspace_id')->constrained('workspaces')->cascadeOnDelete();
                $table->foreignId('plan_id')->constrained('plans')->restrictOnDelete();
                $table->string('status', 25)->default('active'); // active, pending, past_due, cancelled, expired
                $table->string('billing_interval', 20)->default('monthly');
                $table->timestamp('starts_at');
                $table->timestamp('ends_at')->nullable();
                $table->timestamp('current_period_start');
                $table->timestamp('current_period_end');
                $table->unsignedTinyInteger('billing_anchor_day')->default(1);
                $table->boolean('cancel_at_period_end')->default(false);
                $table->timestamp('cancelled_at')->nullable();
                $table->string('external_provider', 30)->nullable();
                $table->string('external_subscription_id', 120)->nullable();
                $table->json('metadata')->nullable();
                $table->timestamps();

                $table->index(['workspace_id', 'status']);
                $table->index('current_period_end');
            });
        }

        if (!Schema::hasTable('subscription_events')) {
            Schema::create('subscription_events', function (Blueprint $table) {
                $table->id();
                $table->foreignId('subscription_id')->constrained('subscriptions')->cascadeOnDelete();
                $table->foreignId('workspace_id')->constrained('workspaces')->cascadeOnDelete();
                $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('event_type', 50);
                $table->foreignId('from_plan_id')->nullable()->constrained('plans')->nullOnDelete();
                $table->foreignId('to_plan_id')->nullable()->constrained('plans')->nullOnDelete();
                $table->json('metadata')->nullable();
                $table->timestamp('created_at')->useCurrent();

                $table->index(['workspace_id', 'created_at']);
            });
        }

        if (!Schema::hasTable('credit_accounts')) {
            Schema::create('credit_accounts', function (Blueprint $table) {
                $table->id();
                $table->foreignId('workspace_id')->unique()->constrained('workspaces')->cascadeOnDelete();
                $table->integer('available_credits')->default(0);
                $table->integer('reserved_credits')->default(0);
                $table->timestamp('last_renewed_period_start')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('credit_transactions')) {
            Schema::create('credit_transactions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('credit_account_id')->constrained('credit_accounts')->restrictOnDelete();
                $table->foreignId('workspace_id')->constrained('workspaces')->restrictOnDelete();
                $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('type', 30); // grant, reserve, settle, release, expire, admin_adjustment
                $table->integer('amount');
                $table->integer('balance_after');
                $table->integer('reserved_after')->default(0);
                $table->string('idempotency_key', 191)->unique();
                $table->string('reference_type', 60)->nullable();
                $table->string('reference_id', 100)->nullable();
                $table->string('status', 20)->default('completed'); // completed, pending, released
                $table->string('description', 255);
                $table->json('metadata')->nullable();
                $table->timestamp('created_at')->useCurrent();

                $table->index(['workspace_id', 'created_at']);
                $table->index(['reference_type', 'reference_id']);
            });
        }

        if (!Schema::hasTable('credit_reservations')) {
            Schema::create('credit_reservations', function (Blueprint $table) {
                $table->id();
                $table->foreignId('credit_account_id')->constrained('credit_accounts')->restrictOnDelete();
                $table->foreignId('workspace_id')->constrained('workspaces')->restrictOnDelete();
                $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('business_project_id')->nullable()->constrained('business_projects')->nullOnDelete();
                $table->string('operation_type', 60);
                $table->integer('credits_reserved');
                $table->string('status', 20)->default('reserved'); // reserved, settled, released
                $table->string('idempotency_key', 191)->unique();
                $table->foreignId('reserve_transaction_id')->nullable()->constrained('credit_transactions')->nullOnDelete();
                $table->foreignId('settlement_transaction_id')->nullable()->constrained('credit_transactions')->nullOnDelete();
                $table->json('metadata')->nullable();
                $table->timestamp('expires_at')->nullable();
                $table->timestamp('settled_at')->nullable();
                $table->timestamp('released_at')->nullable();
                $table->timestamps();

                $table->index(['workspace_id', 'status']);
            });
        }

        if (!Schema::hasTable('usage_records')) {
            Schema::create('usage_records', function (Blueprint $table) {
                $table->id();
                $table->foreignId('workspace_id')->constrained('workspaces')->restrictOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('business_project_id')->nullable()->constrained('business_projects')->nullOnDelete();
                $table->foreignId('credit_reservation_id')->nullable()->constrained('credit_reservations')->nullOnDelete();
                $table->foreignId('credit_transaction_id')->nullable()->constrained('credit_transactions')->nullOnDelete();
                $table->string('operation_type', 60);
                $table->integer('units')->default(1);
                $table->integer('credits_charged')->default(0);
                $table->string('status', 20)->default('reserved'); // reserved, succeeded, failed, released
                $table->string('idempotency_key', 191)->unique();
                $table->json('metadata')->nullable();
                $table->timestamps();

                $table->index(['workspace_id', 'created_at']);
                $table->index(['business_project_id', 'operation_type']);
            });
        }

        if (!Schema::hasColumn('business_projects', 'workspace_id')) {
            Schema::table('business_projects', function (Blueprint $table) {
                $table->foreignId('workspace_id')
                    ->nullable()
                    ->after('user_id')
                    ->constrained('workspaces')
                    ->nullOnDelete();
                $table->index(['workspace_id', 'status']);
            });
        }

        if (!Schema::hasColumn('users', 'current_workspace_id')) {
            Schema::table('users', function (Blueprint $table) {
                $table->foreignId('current_workspace_id')
                    ->nullable()
                    ->after('remember_token')
                    ->constrained('workspaces')
                    ->nullOnDelete();
            });
        }

        $this->seedPlansAndBackfillWorkspaces();
    }

    protected function seedPlansAndBackfillWorkspaces(): void
    {
        $now = now()->utc();

        foreach (config('credits.plans', []) as $planDef) {
            $existing = DB::table('plans')->where('code', $planDef['code'])->first();
            $payload = [
                'name' => $planDef['name'],
                'description' => $planDef['description'],
                'billing_interval' => $planDef['billing_interval'],
                'price_paise' => $planDef['price_paise'],
                'currency' => $planDef['currency'],
                'monthly_credits' => $planDef['monthly_credits'],
                'project_limit' => $planDef['project_limit'],
                'rollover_enabled' => $planDef['rollover_enabled'],
                'entitlements' => json_encode($planDef['entitlements']),
                'is_active' => $planDef['is_active'],
                'is_purchasable' => $planDef['is_purchasable'],
                'is_commercial_finalized' => $planDef['is_commercial_finalized'],
                'sort_order' => $planDef['sort_order'],
                'updated_at' => $now,
            ];

            if ($existing) {
                DB::table('plans')->where('id', $existing->id)->update($payload);
            } else {
                DB::table('plans')->insert(array_merge($payload, [
                    'code' => $planDef['code'],
                    'created_at' => $now,
                ]));
            }
        }

        $freePlan = DB::table('plans')->where('code', 'free')->first();
        if (!$freePlan) {
            return;
        }

        $users = DB::table('users')->orderBy('id')->get();
        foreach ($users as $user) {
            $workspace = DB::table('workspaces')
                ->where('owner_user_id', $user->id)
                ->where('type', 'personal')
                ->first();

            if (!$workspace) {
                $baseSlug = Str::slug($user->name . '-' . $user->id) ?: ('workspace-' . $user->id);
                $slug = $baseSlug;
                $counter = 1;
                while (DB::table('workspaces')->where('slug', $slug)->exists()) {
                    $slug = $baseSlug . '-' . $counter;
                    $counter++;
                }

                $workspaceId = DB::table('workspaces')->insertGetId([
                    'name' => trim($user->name) !== '' ? "{$user->name}'s Workspace" : "Personal Workspace",
                    'slug' => $slug,
                    'type' => 'personal',
                    'owner_user_id' => $user->id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            } else {
                $workspaceId = $workspace->id;
            }

            $memberExists = DB::table('workspace_members')
                ->where('workspace_id', $workspaceId)
                ->where('user_id', $user->id)
                ->exists();
            if (!$memberExists) {
                DB::table('workspace_members')->insert([
                    'workspace_id' => $workspaceId,
                    'user_id' => $user->id,
                    'role' => 'owner',
                    'joined_at' => $now,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            if (empty($user->current_workspace_id)) {
                DB::table('users')
                    ->where('id', $user->id)
                    ->update(['current_workspace_id' => $workspaceId]);
            }

            DB::table('business_projects')
                ->where('user_id', $user->id)
                ->whereNull('workspace_id')
                ->update(['workspace_id' => $workspaceId]);

            $subExists = DB::table('subscriptions')
                ->where('workspace_id', $workspaceId)
                ->exists();
            if (!$subExists) {
                $periodStart = $now->copy();
                $periodEnd = $now->copy()->addMonthNoOverflow();
                DB::table('subscriptions')->insert([
                    'workspace_id' => $workspaceId,
                    'plan_id' => $freePlan->id,
                    'status' => 'active',
                    'billing_interval' => 'monthly',
                    'starts_at' => $periodStart,
                    'current_period_start' => $periodStart,
                    'current_period_end' => $periodEnd,
                    'billing_anchor_day' => (int) $periodStart->day,
                    'cancel_at_period_end' => false,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            $account = DB::table('credit_accounts')->where('workspace_id', $workspaceId)->first();
            if (!$account) {
                $initialCredits = (int) ($freePlan->monthly_credits ?? 0);
                $accountId = DB::table('credit_accounts')->insertGetId([
                    'workspace_id' => $workspaceId,
                    'available_credits' => $initialCredits,
                    'reserved_credits' => 0,
                    'last_renewed_period_start' => $now,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

                if ($initialCredits > 0) {
                    DB::table('credit_transactions')->insert([
                        'credit_account_id' => $accountId,
                        'workspace_id' => $workspaceId,
                        'actor_user_id' => $user->id,
                        'type' => 'grant',
                        'amount' => $initialCredits,
                        'balance_after' => $initialCredits,
                        'reserved_after' => 0,
                        'idempotency_key' => "backfill_grant:workspace:{$workspaceId}",
                        'reference_type' => 'subscription_grant',
                        'reference_id' => (string) $workspaceId,
                        'status' => 'completed',
                        'description' => "Initial {$freePlan->name} monthly credit allocation",
                        'metadata' => json_encode(['plan_code' => $freePlan->code]),
                        'created_at' => $now,
                    ]);
                }
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'current_workspace_id')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropConstrainedForeignId('current_workspace_id');
            });
        }

        if (Schema::hasColumn('business_projects', 'workspace_id')) {
            Schema::table('business_projects', function (Blueprint $table) {
                $table->dropIndex(['workspace_id', 'status']);
                $table->dropConstrainedForeignId('workspace_id');
            });
        }

        Schema::dropIfExists('usage_records');
        Schema::dropIfExists('credit_reservations');
        Schema::dropIfExists('credit_transactions');
        Schema::dropIfExists('credit_accounts');
        Schema::dropIfExists('subscription_events');
        Schema::dropIfExists('subscriptions');
        Schema::dropIfExists('plans');
        Schema::dropIfExists('workspace_members');
        Schema::dropIfExists('workspaces');
    }
};
