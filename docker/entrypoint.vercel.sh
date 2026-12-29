#!/bin/sh
set -e

export PORT="${PORT:-80}"
export SERVER_NAME=":${PORT}"

# Ensure writable runtime directories exist (ephemeral filesystem safe)
mkdir -p \
    /app/storage/framework/cache/data \
    /app/storage/framework/sessions \
    /app/storage/framework/views \
    /app/storage/app/private \
    /app/storage/logs \
    /app/bootstrap/cache

chown -R www-data:www-data /app/storage /app/bootstrap/cache 2>/dev/null || true
chmod -R 775 /app/storage /app/bootstrap/cache 2>/dev/null || true

# Warm Laravel production caches without running database migrations on boot.
# Run migrations separately as a controlled release command:
#   php artisan migrate --force
echo "Warming KREVIORA Laravel caches..."
php artisan config:cache
php artisan route:cache
php artisan view:cache

echo "Starting KREVIORA (FrankenPHP) on port ${PORT}..."
exec frankenphp run --config /etc/caddy/Caddyfile --adapter caddyfile
