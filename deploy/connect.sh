#!/bin/bash
# 내 컴퓨터에서 실행한다. 비밀키를 서버로 옮기고, 도메인을 연결하고, 다시 배포한다.
# 입력한 DNS API 키는 어디에도 저장하지 않는다.
set -euo pipefail
cd "$(dirname "$0")/.."
server="${CHOROC_SERVER:-choroc}"
api="${DNS_API:-https://dns.madcamp-kaist.org}"
env_file="${ENV_FILE:-.env.local}"

[ -f "$env_file" ] || { echo "$env_file 파일이 없습니다."; exit 1; }
ssh -n -o ConnectTimeout=10 "$server" true || { echo "서버에 접속할 수 없습니다. VPN이 켜져 있는지 확인하세요."; exit 1; }

read -r -p "도메인 이름 (그냥 Enter를 누르면 choroc): " name
name="${name:-choroc}"
[[ "$name" =~ ^[a-z0-9]([a-z0-9-]{0,30}[a-z0-9])?$ ]] || { echo "영문 소문자, 숫자, 하이픈만 쓸 수 있습니다."; exit 1; }
read -r -p "개인정보 문의를 받을 이메일 (누구나 볼 수 있음, 나중에 정하려면 Enter): " contact
[[ -z "$contact" || "$contact" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] || { echo "이메일 주소의 모양이 아닙니다. 나중에 정하려면 비워 두세요."; exit 1; }
read -r -s -p "DNS API 키 (화면에 보이지 않음): " key
echo
# 붙여 넣을 때 섞이는 제어 문자, 공백, 따옴표와 앞의 "Bearer"를 걷어 낸다.
key="${key//$'\e[200~'/}"
key="${key//$'\e[201~'/}"
key="$(LC_ALL=C tr -cd '!-~' <<<"$key" | sed -E "s/^(Authorization:)?(Bearer)?//; s/[\"'<>]//g")"
[ -n "$key" ] || { echo "API 키가 비어 있습니다. 키를 복사한 뒤 다시 실행하세요."; exit 1; }
[[ "$key" != *\\* ]] || { echo "API 키에 쓸 수 없는 글자(\\)가 있습니다."; exit 1; }
[[ "$key" == dns_* ]] || echo "참고: 가이드의 키는 dns_로 시작하는데, 입력한 ${#key}글자는 그렇지 않습니다."

# 답의 내용은 body에, 상태 번호는 code에 넣는다.
call() {
  local out
  out="$(curl -sS -m 30 -w $'\n%{http_code}' -K <(printf 'header = "Authorization: Bearer %s"\n' "$key") \
    -X "$1" -H 'Content-Type: application/json' ${3:+-d "$3"} "$api$2")"
  code="${out##*$'\n'}"
  body="${out%$'\n'*}"
}
fail() { echo "$1 (오류 $code)"; echo "$body" | sed -E 's/eyJ[A-Za-z0-9_=-]+/(가림)/g' | head -c 400; echo; exit 1; }

echo "1/4 도메인 신청"
call GET /v1/subdomains
[ "$code" = 200 ] || fail "API 키로 로그인하지 못했습니다."
if ! grep -qE "\"subdomain\" *: *\"$name\"" <<<"$body"; then
  call POST /v1/subdomains "{\"subdomain\":\"$name\"}"
  [[ "$code" = 20* ]] || fail "'$name' 이름을 쓸 수 없습니다. 다른 이름으로 다시 실행하세요."
fi

echo "2/4 터널 연결"
if ! ssh -n "$server" 'systemctl is-active --quiet cloudflared'; then
  call POST /v1/tunnels
  [[ "$code" = 20* ]] || fail "터널을 만들지 못했습니다."
  token="$(grep -oE 'eyJ[A-Za-z0-9_=-]+' <<<"$body" | head -1 || true)"
  if [ -z "$token" ]; then
    call GET /v1/tunnels/token
    token="$(grep -oE 'eyJ[A-Za-z0-9_=-]+' <<<"$body" | head -1 || true)"
  fi
  [ -n "$token" ] || fail "터널 설치 정보를 받지 못했습니다."
  ssh "$server" 'read -r token; sudo cloudflared service install "$token" >/dev/null 2>&1; systemctl is-active --quiet cloudflared' <<<"$token" \
    || { echo "서버에서 터널을 켜지 못했습니다."; exit 1; }
fi
call GET /v1/tunnels
if ! grep -qE "\"fqdn\" *: *\"$name\.madcamp-kaist\.org\"" <<<"$body"; then
  call POST /v1/tunnels/hostnames "{\"subdomain\":\"$name\",\"localPort\":3000}"
  [[ "$code" = 20* ]] || fail "도메인을 터널에 연결하지 못했습니다."
fi

echo "3/4 비밀키를 서버로 옮기기"
# 로그인 비밀값, DB 주소, AI 모델과 하루 한도는 서버의 것을 그대로 쓴다.
# 모델을 정한 적이 없으면 모두 Sol로 시작한다.
names='OPENAI_API_KEY|KAKAO_REST_API_KEY|KAKAO_CLIENT_SECRET|NEXT_PUBLIC_FIREBASE_API_KEY|NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN|NEXT_PUBLIC_FIREBASE_PROJECT_ID'
{
  grep -E "^($names)=" "$env_file"
  echo "APP_URL=https://$name.madcamp-kaist.org"
  if [ -n "$contact" ]; then echo "CONTACT_EMAIL=$contact"; fi
} | ssh "$server" '
  set -e
  umask 077
  new="$(mktemp)"; trap "rm -f $new $new.all" EXIT
  cat > "$new"
  sudo cat /etc/choroc/env | grep -vE "^($(cut -d= -f1 "$new" | paste -sd "|" -))=" > "$new.all" || true
  cat "$new" >> "$new.all"
  for model in AI_DIARY_MODEL AI_ANALYZE_MODEL AI_WRITE_MODEL AI_CHECK_MODEL; do
    grep -q "^$model=" "$new.all" || echo "$model=gpt-6.2-sol" >> "$new.all"
  done
  sudo install -o root -g choroc -m 640 "$new.all" /etc/choroc/env
'

echo "4/4 다시 배포 (1분쯤 걸립니다)"
ssh -n -o ServerAliveInterval=15 "$server" choroc-deploy | tail -1
echo "주소: https://$name.madcamp-kaist.org"
