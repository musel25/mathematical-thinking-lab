#!/usr/bin/env bash
# Publishes the committed version to https://mathlab.musel.dev and goes back if the check fails.
# Usage: deploy/deploy.sh   (needs the SSH host "my-vps")
set -euo pipefail
cd "$(dirname "$0")/.."
host=${DEPLOY_HOST:-my-vps}
site=https://mathlab.musel.dev
root=/var/www/mathlab

[ -z "$(git status --porcelain)" ] || { echo 'Commit your changes first.' >&2; exit 1; }
sha=$(git rev-parse HEAD)
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
npx tsc --noEmit
npx vite build --outDir "$out" --emptyOutDir --logLevel warn
echo "$sha" > "$out/version.txt"
chmod -R a+rX "$out"

old=$(ssh "$host" "readlink $root/current || true")
rsync -a --delete "$out/" "$host:$root/releases/$sha/"
# The API keeps older browsers working, so it goes first. It restarts only when its file changed.
if ! cmp -s server/api.mjs <(ssh "$host" "cat $root/api/api.mjs 2>/dev/null || true"); then
  ssh "$host" "mkdir -p $root/api && { [ ! -f $root/api/api.mjs ] || cp $root/api/api.mjs $root/api/previous.mjs; }"
  rsync -a --chmod=a+r server/api.mjs "$host:$root/api/api.mjs"
  ssh "$host" 'sudo -n systemctl restart mathlab-api'
  if ! curl -fsS --retry 5 --retry-all-errors --max-time 15 "$site/api/health" > /dev/null; then
    ssh "$host" "[ ! -f $root/api/previous.mjs ] || { cp $root/api/previous.mjs $root/api/api.mjs; sudo -n systemctl restart mathlab-api; }"
    echo 'The API check failed. The site did not change.' >&2
    exit 1
  fi
fi
# mv -T replaces the link in one step, so no request sees a missing site.
activate() { ssh "$host" "ln -sfn $1 $root/next && mv -T $root/next $root/current"; }
activate "releases/$sha"

if [ "$(curl -fsS --retry 3 --max-time 15 "$site/version.txt")" = "$sha" ] && curl -fsS --max-time 15 "$site/" | cmp -s - "$out/index.html"; then
  echo "Live: $site ($sha)"
  ssh "$host" "cd $root/releases && ls -1t | tail -n +6 | xargs -r rm -rf --"
else
  echo 'The live check failed.' >&2
  if [ -n "$old" ]; then activate "$old"; echo "Restored $old" >&2; fi
  exit 1
fi
