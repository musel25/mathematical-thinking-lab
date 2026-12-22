#!/usr/bin/env bash
# Manages accounts on the server. The link that it prints is a secret: send it only to that person.
# Usage: deploy/account.sh add|reset|remove <username>   or   deploy/account.sh list
set -euo pipefail
host=${DEPLOY_HOST:-my-vps}
[[ "${1:-}" =~ ^(add|reset|remove|list)$ && "${2:-}" =~ ^[A-Za-z0-9._-]*$ ]] || { sed -n 3p "$0" >&2; exit 1; }
ssh "$host" "sudo -u mathlab env NODE_NO_WARNINGS=1 MATHLAB_ORIGIN=https://mathlab.musel.dev MATHLAB_DATABASE=/var/lib/mathlab/progress.sqlite node /var/www/mathlab/api/api.mjs $1 ${2:-}"
