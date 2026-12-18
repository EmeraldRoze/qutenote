#!/bin/zsh
# launchd entry for the archives worker (see apps/api/scripts/archives-worker.ts)
cd "$(dirname "$0")/../../apps/api" || exit 1
set -a; source ../../.env; set +a
LOCK="$HOME/Library/Application Support/QuteNote/archives-worker.lock"
mkdir -p "${LOCK:h}"
if ! mkdir "$LOCK" 2>/dev/null; then
  # a run older than 6 hours is stuck: take over
  if [[ -n $(find "$LOCK" -maxdepth 0 -mmin +360) ]]; then rm -rf "$LOCK"; mkdir "$LOCK"; else exit 0; fi
fi
trap 'rm -rf "$LOCK"' EXIT
echo "--- $(date '+%Y-%m-%d %H:%M:%S')"
../../node_modules/.bin/tsx scripts/archives-worker.ts
