#!/usr/bin/env bash
set -euo pipefail

# Citizen Shield / LegalGuardian Replit launcher
# Starts the Express API on /api and the Expo app on / in the same Repl.

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

export NODE_ENV="${NODE_ENV:-development}"
export API_PORT="${API_PORT:-8080}"
export APP_PORT="${APP_PORT:-22105}"

corepack enable >/dev/null 2>&1 || true

# Replit normally sets REPLIT_DEV_DOMAIN. Fall back to EXPO_PUBLIC_DOMAIN if needed.
if [[ -n "${REPLIT_DEV_DOMAIN:-}" ]]; then
  export EXPO_PUBLIC_DOMAIN="${EXPO_PUBLIC_DOMAIN:-$REPLIT_DEV_DOMAIN}"
fi

# Allow native Expo builds to call a deployed API domain if supplied.
if [[ -n "${EXPO_PUBLIC_API_URL:-}" ]]; then
  echo "Using EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL"
fi

echo "Starting Citizen Shield..."
echo "- API:  PORT=$API_PORT  paths=/api"
echo "- App:  PORT=$APP_PORT  paths=/"
echo "- Domain: ${EXPO_PUBLIC_DOMAIN:-not set yet}"

cleanup() {
  echo "Stopping Citizen Shield processes..."
  jobs -p | xargs -r kill 2>/dev/null || true
}
trap cleanup EXIT INT TERM

PORT="$API_PORT" corepack pnpm --filter @workspace/api-server run dev &
API_PID=$!

# Give the API a second to start building before Metro logs begin.
sleep 1

PORT="$APP_PORT" corepack pnpm --filter @workspace/legal-guardian run dev &
APP_PID=$!

while true; do
  if ! kill -0 "$API_PID" 2>/dev/null; then
    wait "$API_PID" || exit $?
    exit 1
  fi

  if ! kill -0 "$APP_PID" 2>/dev/null; then
    wait "$APP_PID" || exit $?
    exit 1
  fi

  sleep 1
done
