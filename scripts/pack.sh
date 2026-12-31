#!/usr/bin/env bash
# Writes the built site and its settings, read from the environment, to one archive: scripts/pack.sh <file>
set -euo pipefail
cd "$(dirname "$0")/.."

tmp=$(mktemp -d)
trap 'rm -r "$tmp"' EXIT
ln -s "$PWD/.furin/build/bun" "$tmp/site"
# A missing setting stops here, before the server is asked to start a site that cannot.
(umask 077 && jq --null-input '
  env
  | { RECHOP_API_URL, RECHOP_CLIENT_ID, RECHOP_CLIENT_SECRET, RECHOP_STORE_ID, SESSION_KEY, SITE_URL }
  | with_entries(if (.value // "") == "" then error("\(.key) is not set") else . end)
' >"$tmp/env.json")
(umask 077 && tar --create --zstd --dereference --exclude='site/*.ts' --file "$1" --directory "$tmp" env.json site)
