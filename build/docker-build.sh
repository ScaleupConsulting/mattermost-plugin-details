#!/usr/bin/env bash
# Builds and tests the webapp bundle inside a node container, so no host toolchain is needed.
# Usage: build/docker-build.sh   (output: dist/<plugin id>-<version>.tar.gz)
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
CACHE="${BUILD_CACHE_DIR:-${TMPDIR:-/var/tmp}/mattermost-plugin-details-cache}"
mkdir -p "$CACHE/npm"
docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -e npm_config_cache=/npmcache -v "$CACHE/npm:/npmcache" \
    -v "$ROOT:/src" -w /src/webapp node:24 sh -euc 'npm ci --no-audit --no-fund && npx jest --forceExit && npx tsc && npm run build'
ID="$(jq -r .id plugin.json)"
VERSION="$(jq -r .version plugin.json)"
rm -rf dist && mkdir -p "dist/$ID/webapp"
cp plugin.json LICENSE "dist/$ID/"
cp -r webapp/dist "dist/$ID/webapp/"
tar -C dist -czf "dist/$ID-$VERSION.tar.gz" "$ID"
echo "plugin built at: dist/$ID-$VERSION.tar.gz"
