#!/usr/bin/env bash
# Deploy one CI-published Fact Lens release into the factlensv2 Compose project (shared PostgreSQL and Redis, ADR-075).
# Run on the production host from /opt/platform/apps/factlensv2/deploy.sh.
# Settings come from ONE file on the host (FACTLENS_ENV_FILE). compose.yaml maps each service's variables from it.
set -euo pipefail

APP_DIR="${DEPLOY_DIR:-/opt/platform/apps/factlensv2}"
ENV_FILE="${FACTLENS_ENV_FILE:-/opt/platform/shared/env/factlensv2/.env}"
SHA="${1:-}"

if [[ ! "$SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Usage: $0 <40-character CI-published commit SHA>" >&2
  exit 2
fi

cd "$APP_DIR"
if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE (copy deploy/staging/factlensv2.env.example there and fill it in)" >&2
  exit 1
fi
if [[ -n "$(find "$ENV_FILE" -perm /077 -print 2>/dev/null)" ]]; then
  echo "$ENV_FILE must be readable only by root (chmod 600)" >&2
  exit 1
fi

exec 9>"$APP_DIR/.deploy.lock"
if ! flock -n 9; then
  echo "Another factlensv2 deployment is already running." >&2
  exit 1
fi

PREVIOUS_SHA=""
if [[ -f .deployed-sha ]]; then
  PREVIOUS_SHA="$(cat .deployed-sha)"
fi

# IMAGE_TAG comes from the shell, so the secrets file is never edited or copied.
export IMAGE_TAG="$SHA"
dc=(docker compose --project-name factlensv2 --env-file "$ENV_FILE" -f compose.yaml)

# The shared PostgreSQL and Redis (ADR-075) must already be running and attached to data_private.
for container in postgres redis; do
  state="$(docker inspect --format '{{.State.Status}}' "$container" 2>/dev/null || true)"
  if [[ "$state" != running ]]; then
    echo "Shared container $container is not running (state: ${state:-missing})" >&2
    exit 1
  fi
  if ! docker inspect --format '{{range $name, $network := .NetworkSettings.Networks}}{{println $name}}{{end}}' "$container" | grep -Fxq data_private; then
    echo "Shared container $container is not attached to data_private" >&2
    exit 1
  fi
done

echo "Pulling the release images for $SHA"
"${dc[@]}" pull migrate api worker web newsroom

wait_health() {
  local service="$1" deadline=$((SECONDS + 180)) container state
  container="$("${dc[@]}" ps -q "$service")"
  if [[ -z "$container" ]]; then
    echo "No container was created for $service" >&2
    return 1
  fi
  while (( SECONDS < deadline )); do
    state="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container" 2>/dev/null || true)"
    case "$state" in
      healthy|running) return 0 ;;
      exited|dead|unhealthy)
        echo "$service entered state $state" >&2
        "${dc[@]}" logs --tail=100 "$service" >&2 || true
        return 1
        ;;
    esac
    sleep 3
  done
  echo "Timed out waiting for $service (last state: ${state:-unknown})" >&2
  "${dc[@]}" logs --tail=100 "$service" >&2 || true
  return 1
}

echo "Running the migration release step for $SHA"
"${dc[@]}" up --no-deps --abort-on-container-exit --exit-code-from migrate migrate

echo "Starting the application services"
"${dc[@]}" up -d api worker web newsroom
for service in api worker web newsroom; do
  wait_health "$service"
done

printf '%s\n' "$SHA" > .deployed-sha
chmod 644 .deployed-sha
echo "factlensv2 is healthy at $SHA"
if [[ -n "$PREVIOUS_SHA" && "$PREVIOUS_SHA" != "$SHA" ]]; then
  echo "Previous release: $PREVIOUS_SHA (rollback: $0 $PREVIOUS_SHA)"
fi
