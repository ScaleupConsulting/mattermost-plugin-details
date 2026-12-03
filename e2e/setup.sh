#!/usr/bin/env bash
# Recreates the throwaway details-e2e Mattermost from nothing and installs the plugin.
set -euo pipefail
cd "$(dirname "$0")"
docker compose down -v
docker compose up -d
for i in $(seq 1 60); do curl -sf http://127.0.0.1:18265/api/v4/system/ping >/dev/null && break; sleep 3; done
X="docker exec details-e2e-mattermost-1 mmctl --local"
$X user create --email admin@example.com --username admin --password 'Fake-e2e-Pass-123!' --system-admin >/dev/null
$X team create --name team --display-name Team >/dev/null
$X team users add team admin
docker cp "$(ls ../dist/com.scaleupconsulting.details-*.tar.gz | tail -1)" details-e2e-mattermost-1:/tmp/details.tar.gz
$X plugin add /tmp/details.tar.gz
$X plugin enable com.scaleupconsulting.details
