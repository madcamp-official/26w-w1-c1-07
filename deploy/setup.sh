#!/bin/bash
# 서버에 처음 한 번만 실행한다. 여러 번 실행해도 이미 만든 것은 그대로 둔다.
# Node.js 22와 PostgreSQL 18을 설치한 뒤에 쓴다.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"

# 초록만 쓰는 계정. 로그인할 수 없고 관리자 권한도 없다.
id choroc >/dev/null 2>&1 || sudo useradd --system --home-dir /srv/choroc --shell /usr/sbin/nologin choroc
sudo install -d -o choroc -g choroc -m 750 /srv/choroc /srv/choroc/releases
sudo install -d -o postgres -g postgres -m 700 /var/backups/choroc

# DB. 같은 이름의 서버 계정만 들어올 수 있어서 비밀번호가 필요 없다.
sudo -u postgres psql -Atc "SELECT 1 FROM pg_roles WHERE rolname = 'choroc'" | grep -q 1 || sudo -u postgres createuser choroc
sudo -u postgres psql -Atc "SELECT 1 FROM pg_database WHERE datname = 'choroc'" | grep -q 1 || sudo -u postgres createdb -O choroc choroc

# 저장에 실패한 글의 내용이 DB의 오류 기록에 남지 않게 한다.
sudo -u postgres psql -qAt -c "ALTER SYSTEM SET log_error_verbosity = 'terse'" -c "SELECT pg_reload_conf()" >/dev/null

# 비밀값을 넣는 파일. 저장소에 올리지 않고 서버에만 둔다.
sudo install -d -m 755 /etc/choroc
if ! sudo test -f /etc/choroc/env; then
  {
    echo "DATABASE_URL=postgresql://choroc@/choroc?host=/var/run/postgresql"
    echo "LOGIN_ID_SECRET=$(openssl rand -hex 32)"
  } | sudo install -o root -g choroc -m 640 /dev/stdin /etc/choroc/env
fi

sudo install -m 755 "$here/deploy.sh" /usr/local/bin/choroc-deploy
sudo install -m 755 "$here/backup.sh" /usr/local/bin/choroc-backup
sudo install -m 644 "$here/choroc.service" "$here/choroc-backup.service" "$here/choroc-backup.timer" /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable choroc.service
sudo systemctl enable --now choroc-backup.timer
