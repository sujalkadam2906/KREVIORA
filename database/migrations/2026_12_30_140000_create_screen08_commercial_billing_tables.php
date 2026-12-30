<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Extend plans table with annual pricing & unambiguous launch quota columns
        Schema::table('plans', function (Blueprint $table) {
            if (!Schema::hasColumn('plans', 'annual_price_paise')) {
                $table->integer('annual_price_paise')->nullable()->after('price_paise');
            }
            if (!Schema::hasColumn('plans', 'published_site_limit')) {
                $table->integer('published_site_limit')->nullable()->after('project_limit');
            }
            if (!Schema::hasColumn('plans', 'custom_domain_limit')) {
                $table->integer('custom_domain_limit')->nullable()->after('published_site_limit');
            }
            if (!Schema::hasColumn('plans', 'seat_limit')) {
                $table->integer('seat_limit')->nullable()->after('custom_domain_limit');
            }
            if (!Schema::hasColumn('plans', 'is_topup_eligible')) {
                $table->boolean('is_topup_eligible')->default(false)->after('rollover_enabled');
            }
            if (!Schema::hasColumn('plans', 'tax_inclusive')) {
                $table->boolean('tax_inclusive')->default(false)->after('is_topup_eligible');
            }
        });

        // 2. Extend subscriptions with provider state, grace period & scheduled downgrade fields
        Schema::table('subscriptions', function (Blueprint $table) {
            if (!Schema::hasColumn('subscriptions', 'provider')) {
                $table->string('provider', 30)->nullable()->after('external_subscription_id');
            }
            if (!Schema::hasColumn('subscriptions', 'provider_plan_id')) {
                $table->string('provider_plan_id', 120)->nullable()->after('provider');
            }
            if (!Schema::hasColumn('subscriptions', 'provider_status')) {
                $table->string('provider_status', 40)->nullable()->after('provider_plan_id');
            }
            if (!Schema::hasColumn('subscriptions', 'grace_period_ends_at')) {
                $table->timestamp('grace_period_ends_at')->nullable()->after('cancelled_at');
            }
            if (!Schema::hasColumn('subscriptions', 'pending_plan_id')) {
                $table->foreignId('pending_plan_id')->nullable()->after('grace_period_ends_at')->constrained('plans')->nullOnDelete();
            }
            if (!Schema::hasColumn('subscriptions', 'pending_billing_interval')) {
                $table->string('pending_billing_interval', 20)->nullable()->after('pending_plan_id');
            }
            if (!Schema::hasColumn('subscriptions', 'plan_snapshot')) {
                $table->json('plan_snapshot')->nullable()->after('pending_billing_interval');
            }
            if (!Schema::hasColumn('subscriptions', 'last_synced_at')) {
                $table->timestamp('last_synced_at')->nullable()->after('plan_snapshot');
            }
        });

        // 3. Extend credit_accounts & credit_reservations for separate included vs purchased credits
        Schema::table('credit_accounts', function (Blueprint $table) {
            if (!Schema::hasColumn('credit_accounts', 'purchased_credits')) {
                $table->integer('purchased_credits')->default(0)->after('available_credits');
            }
        });

        Schema::table('credit_reservations', function (Blueprint $table) {
            if (!Schema::hasColumn('credit_reservations', 'included_reserved')) {
                $table->integer('included_reserved')->default(0)->after('credits_reserved');
            }
            if (!Schema::hasColumn('credit_reservations', 'purchased_reserved')) {
                $table->integer('purchased_reserved')->default(0)->after('included_reserved');
            }
            if (!Schema::hasColumn('credit_reservations', 'lot_allocations')) {
                $table->json('lot_allocations')->nullable()->after('purchased_reserved');
            }
        });

        // 4. One-time credit top-up packs catalogue
        if (!Schema::hasTable('credit_packs')) {
            Schema::create('credit_packs', function (Blueprint $table) {
                $table->id();
                $table->string('code', 50)->unique();
                $table->string('name', 80);
                $table->text('description')->nullable();
                $table->integer('credits');
                $table->integer('price_paise')->nullable();
                $table->string('currency', 3)->default('INR');
                $table->integer('expiry_months')->default(12);
                $table->boolean('is_active')->default(true);
                $table->boolean('is_test_only')->default(true);
                $table->boolean('is_purchasable')->default(false);
                $table->integer('sort_order')->default(0);
                $table->timestamps();
            });
        }

        // 5. Persistent payment transactions / checkout attempts (subscriptions & top-ups)
        if (!Schema::hasTable('payment_transactions')) {
            Schema::create('payment_transactions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('workspace_id')->constrained('workspaces')->restrictOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('subscription_id')->nullable()->constrained('subscriptions')->nullOnDelete();
                $table->foreignId('plan_id')->nullable()->constrained('plans')->nullOnDelete();
                $table->foreignId('credit_pack_id')->nullable()->constrained('credit_packs')->nullOnDelete();
                $table->string('type', 30); // subscription | credit_topup
                $table->string('provider', 30)->default('razorpay');
                $table->string('provider_mode', 16)->default('test'); // test | live
                $table->string('provider_order_id', 120)->nullable()->unique();
                $table->string('provider_subscription_id', 120)->nullable()->index();
                $table->string('provider_payment_id', 120)->nullable()->unique();
                $table->string('provider_invoice_id', 120)->nullable();
                $table->string('provider_plan_id', 120)->nullable();
                $table->string('billing_interval', 20)->nullable(); // monthly | annual
                $table->string('idempotency_key', 191)->unique();
                $table->integer('subtotal_paise')->default(0);
                $table->integer('tax_paise')->default(0);
                $table->integer('amount_paise')->default(0);
                $table->string('currency', 3)->default('INR');
                $table->string('status', 30)->default('pending');
                $table->integer('refunded_amount_paise')->default(0);
                $table->string('receipt_url', 500)->nullable();
                $table->json('item_snapshot')->nullable();
                $table->string('error_code', 80)->nullable();
                $table->string('error_description', 255)->nullable();
                $table->timestamp('verified_at')->nullable();
                $table->timestamp('paid_at')->nullable();
                $table->timestamp('refunded_at')->nullable();
                $table->timestamps();

                $table->index(['workspace_id', 'created_at']);
                $table->index(['workspace_id', 'status']);
                $table->index(['type', 'status']);
            });
        }

        // 6. Purchased top-up credit lots with separate expiry tracking
        if (!Schema::hasTable('credit_lots')) {
            Schema::create('credit_lots', function (Blueprint $table) {
                $table->id();
                $table->foreignId('credit_account_id')->constrained('credit_accounts')->restrictOnDelete();
                $table->foreignId('workspace_id')->constrained('workspaces')->restrictOnDelete();
                $table->foreignId('payment_transaction_id')->nullable()->constrained('payment_transactions')->nullOnDelete();
                $table->string('pack_code', 50)->nullable();
                $table->integer('initial_credits');
                $table->integer('remaining_credits');
                $table->string('status', 20)->default('active'); // active | exhausted | expired | refunded
                $table->timestamp('expires_at');
                $table->timestamps();

                $table->index(['workspace_id', 'status', 'expires_at']);
            });
        }

        // 7. Durable webhook event inbox for signature-verified idempotent processing
        if (!Schema::hasTable('webhook_events')) {
            Schema::create('webhook_events', function (Blueprint $table) {
                $table->id();
                $table->string('provider', 30)->default('razorpay');
                $table->string('event_id', 191)->unique();
                $table->string('event_type', 80);
                $table->string('provider_entity_id', 120)->nullable()->index();
                $table->boolean('signature_valid')->default(false);
                $table->string('processing_status', 30)->default('received'); // received | processing | processed | ignored_duplicate | failed
                $table->unsignedInteger('attempts')->default(0);
                $table->json('payload_sanitized')->nullable();
                $table->string('error_message', 500)->nullable();
                $table->timestamp('received_at')->useCurrent();
                $table->timestamp('processed_at')->nullable();
                $table->timestamps();

                $table->index(['provider', 'event_type', 'processing_status']);
            });
        }

        $this->syncLaunchPlansAndPacks();
    }

    protected function syncLaunchPlansAndPacks(): void
    {
        $now = now()->utc();

        foreach (config('credits.plans', []) as $planDef) {
            $payload = [
                'name' => $planDef['name'],
                'description' => $planDef['description'],
                'billing_interval' => $planDef['billing_interval'],
                'price_paise' => $planDef['price_paise'],
                'annual_price_paise' => $planDef['annual_price_paise'] ?? null,
                'currency' => $planDef['currency'],
                'monthly_credits' => $planDef['monthly_credits'],
                'project_limit' => $planDef['project_limit'],
                'published_site_limit' => $planDef['published_site_limit'] ?? null,
                'custom_domain_limit' => $planDef['custom_domain_limit'] ?? null,
                'seat_limit' => $planDef['seat_limit'] ?? null,
                'rollover_enabled' => $planDef['rollover_enabled'],
                'is_topup_eligible' => $planDef['is_topup_eligible'] ?? false,
                'tax_inclusive' => $planDef['tax_inclusive'] ?? false,
                'entitlements' => json_encode($planDef['entitlements']),
                'is_active' => $planDef['is_active'],
                'is_purchasable' => $planDef['is_purchasable'],
                'is_commercial_finalized' => $planDef['is_commercial_finalized'],
                'sort_order' => $planDef['sort_order'],
                'updated_at' => $now,
            ];

            $existing = DB::table('plans')->where('code', $planDef['code'])->first();
            if ($existing) {
                DB::table('plans')->where('id', $existing->id)->update($payload);
            } else {
                DB::table('plans')->insert(array_merge($payload, [
                    'code' => $planDef['code'],
                    'created_at' => $now,
                ]));
            }
        }

        foreach (config('credits.credit_packs', []) as $packDef) {
            $payload = [
                'name' => $packDef['name'],
                'description' => $packDef['description'],
                'credits' => $packDef['credits'],
                'price_paise' => $packDef['price_paise'],
                'currency' => $packDef['currency'],
                'expiry_months' => $packDef['expiry_months'],
                'is_active' => $packDef['is_active'],
                'is_test_only' => $packDef['is_test_only'],
                'is_purchasable' => $packDef['is_purchasable'],
                'sort_order' => $packDef['sort_order'],
                'updated_at' => $now,
            ];

            $existing = DB::table('credit_packs')->where('code', $packDef['code'])->first();
            if ($existing) {
                DB::table('credit_packs')->where('id', $existing->id)->update($payload);
            } else {
                DB::table('credit_packs')->insert(array_merge($payload, [
                    'code' => $packDef['code'],
                    'created_at' => $now,
                ]));
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('webhook_events');
        Schema::dropIfExists('credit_lots');
        Schema::dropIfExists('payment_transactions');
        Schema::dropIfExists('credit_packs');

        Schema::table('credit_reservations', function (Blueprint $table) {
            $cols = array_values(array_filter(['included_reserved', 'purchased_reserved', 'lot_allocations'], fn ($c) => Schema::hasColumn('credit_reservations', $c)));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('credit_accounts', function (Blueprint $table) {
            if (Schema::hasColumn('credit_accounts', 'purchased_credits')) {
                $table->dropColumn('purchased_credits');
            }
        });

        Schema::table('subscriptions', function (Blueprint $table) {
            if (Schema::hasColumn('subscriptions', 'pending_plan_id')) {
                $table->dropConstrainedForeignId('pending_plan_id');
            }
            $cols = array_values(array_filter([
                'provider',
                'provider_plan_id',
                'provider_status',
                'grace_period_ends_at',
                'pending_billing_interval',
                'plan_snapshot',
                'last_synced_at',
            ], fn ($c) => Schema::hasColumn('subscriptions', $c)));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('plans', function (Blueprint $table) {
            $cols = array_values(array_filter([
                'annual_price_paise',
                'published_site_limit',
                'custom_domain_limit',
                'seat_limit',
                'is_topup_eligible',
                'tax_inclusive',
            ], fn ($c) => Schema::hasColumn('plans', $c)));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
