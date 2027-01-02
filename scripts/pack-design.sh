#!/bin/bash
# 디자인을 맡길 때 전달하는 묶음(handoff/choroc-design.zip)을 지금 코드로 다시 만든다.
# 비밀키(.env.local)와 DB는 넣지 않는다. 화면 그림은 handoff/screenshots에 둔다.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
out="$work/choroc-design"
mkdir -p "$out/prototype"
cp docs/design-handoff.md "$out/"
cp docs/prototype/test2.html "$out/prototype/"
cp -R handoff/screenshots "$out/"
cp -R app lib proxy.ts package.json package-lock.json tsconfig.json next.config.ts eslint.config.mjs "$out/"
find "$out" -name .DS_Store -delete
rm -f handoff/choroc-design.zip
(cd "$work" && zip -qr choroc-design.zip choroc-design)
mv "$work/choroc-design.zip" handoff/
echo "handoff/choroc-design.zip을 만들었습니다."
