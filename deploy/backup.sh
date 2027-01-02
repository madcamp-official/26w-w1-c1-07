#!/bin/bash
# DB를 파일 하나로 저장하고 7일이 지난 파일은 지운다. postgres 계정으로 실행한다.
set -euo pipefail
umask 077
file="/var/backups/choroc/choroc-$(date +%Y%m%d-%H%M%S).dump"
pg_dump --format=custom --file="$file.part" choroc
mv "$file.part" "$file"
find /var/backups/choroc -name 'choroc-*' -mmin +10080 -delete
