#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
git pull --ff-only origin main
npm ci --include=dev
npm run build
sudo -n /usr/bin/systemctl restart nayora.service
curl --fail --silent --show-error --retry 5 --retry-connrefused \
  --max-time 5 http://127.0.0.1:4173/ --output /dev/null
