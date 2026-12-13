#!/usr/bin/env bash
# Publish the independent static frontend; FastAPI is deployed from its own repository.
set -euo pipefail

SERVER="${CODEHOG_DEPLOY_SERVER:?Set CODEHOG_DEPLOY_SERVER, for example user@server}"
API_BASE_URL="${CODEHOG_API_BASE_URL:-/codehog/hog}"
FRONTEND_BASE_PATH="${CODEHOG_FRONTEND_BASE_PATH:-/codehog}"
PUBLIC_URL="${CODEHOG_PUBLIC_URL:-https://maks.my/codehog/}"
cd "$(dirname "$0")/.."

CONFIG_FILE="$(mktemp)"
trap 'rm -f "$CONFIG_FILE"' EXIT
node -e '
  const [apiBaseUrl, basePath] = process.argv.slice(1);
  process.stdout.write(`window.CODEHOG_CONFIG = Object.freeze(${JSON.stringify({ apiBaseUrl, basePath })});\n`);
' "$API_BASE_URL" "$FRONTEND_BASE_PATH" > "$CONFIG_FILE"

rsync -az --no-owner --no-group --delete \
  --exclude .git --exclude node_modules --exclude .env --exclude .DS_Store \
  ./ "$SERVER:/var/www/codehog-frontend/"
rsync -az --no-owner --no-group "$CONFIG_FILE" "$SERVER:/var/www/codehog-frontend/static/js/config.js"
ssh "$SERVER" 'sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile && sudo systemctl reload caddy'
curl --fail --silent "$PUBLIC_URL" > /dev/null
printf 'Frontend deployed: %s\n' "$PUBLIC_URL"
