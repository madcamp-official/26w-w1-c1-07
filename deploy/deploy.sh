#!/bin/bash
# GitHub의 최신 코드를 받아 새 폴더에서 빌드하고, 성공했을 때만 서비스를 바꾼다.
# 사용법: choroc-deploy [브랜치]   (정하지 않으면 main)
set -euo pipefail
branch="${1:-main}"
repo=https://github.com/madcamp-official/26w-w1-c1-07.git
root=/srv/choroc
release="$root/releases/$(date +%Y%m%d-%H%M%S)"
as() { sudo -u choroc env HOME="$root" NEXT_TELEMETRY_DISABLED=1 "$@"; }

as git clone --quiet --depth 1 --branch "$branch" "$repo" "$release"
as ln -s /etc/choroc/env "$release/.env.local"
cd /
as npm --prefix "$release" ci --no-audit --no-fund --loglevel=error
as npm --prefix "$release" run db:migrate
as npm --prefix "$release" run build

previous="$(sudo readlink "$root/current" || true)"
as ln -sfn "$release" "$root/current"
sudo systemctl restart choroc

for _ in $(seq 1 20); do
  if curl -fs -o /dev/null http://127.0.0.1:3000/login; then
    echo "배포했습니다: $(as git -C "$release" log -1 --format='%h %s')"
    # 되돌릴 때 쓰도록 최근 세 개만 남긴다.
    sudo sh -c "ls -1d $root/releases/* | head -n -3 | xargs -r rm -rf"
    exit 0
  fi
  sleep 1
done

echo "새 버전이 열리지 않아 이전 버전으로 되돌립니다." >&2
sudo journalctl -u choroc -n 30 --no-pager >&2
if [ -n "$previous" ]; then
  as ln -sfn "$previous" "$root/current"
  sudo systemctl restart choroc
fi
exit 1
