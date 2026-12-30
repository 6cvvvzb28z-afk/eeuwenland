#!/bin/sh
# npm run deploy : builds the home screen version, checks that it starts without internet, and puts it on the branch gh-pages (the public site)
set -e
cd "$(dirname "$0")/.."
node test/art_version.js
node pwa/build.js
if [ "$1" != "--snel" ]; then node test/offline.js; fi
version=$(node -p "require('./package.json').version")
export GIT_INDEX_FILE="$(mktemp -u)"
git --work-tree=dist add -A .
tree=$(git write-tree)
rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
git fetch -q origin gh-pages 2>/dev/null && parent="-p $(git rev-parse FETCH_HEAD)" || parent=""
if [ -n "$parent" ] && [ "$(git rev-parse FETCH_HEAD^{tree})" = "$tree" ]; then echo "De site is al bijgewerkt."; exit 0; fi
commit=$(git commit-tree "$tree" $parent -m "Eeuwenland $version ($(git rev-parse --short HEAD))")
git push origin "$commit:refs/heads/gh-pages"
echo "Op de site gezet: Eeuwenland $version"
