#!/usr/bin/env bash
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$SCRIPT_DIR/backend"
FRONTEND="$SCRIPT_DIR/frontend"
PORT="${PORT:-3001}"
BASE="http://localhost:${PORT}"
API="$BASE/api"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; CYAN='\033[0;36m'; NC='\033[0m'
PASS=0; FAIL=0; SKIP=0; FAILURES=""

ok()   { echo -e "  ${GREEN}✓${NC} $1"; PASS=$((PASS+1)); }
fail() { echo -e "  ${RED}✗${NC} $1"; echo -e "       ${RED}→ $2${NC}"; FAIL=$((FAIL+1)); FAILURES="$FAILURES\n    ✗ $1: $2"; }
skip() { echo -e "  ${YELLOW}○${NC} $1"; SKIP=$((SKIP+1)); }
section() { echo -e "\n${CYAN}━━━ $1 ━━━${NC}"; }

require() { command -v "$1" >/dev/null 2>&1 || { echo -e "${RED}Missing: $1${NC}"; exit 1; }; }

test_get() {
  local desc="$1" url="$2" expect="$3" cookie="${4:-}"
  local code
  if [ -n "$cookie" ]; then code=$(curl -s -o /tmp/r.json -w '%{http_code}' -H "Cookie: $cookie" "$url" --max-time 8); else code=$(curl -s -o /tmp/r.json -w '%{http_code}' "$url" --max-time 8); fi
  [ "$code" = "$expect" ] && ok "$desc (HTTP $code)" || fail "$desc" "Expected $expect got $code"
}

test_post() {
  local desc="$1" url="$2" data="$3" expect="$4" cookie="${5:-}"
  local code
  if [ -n "$cookie" ]; then code=$(curl -s -o /tmp/r.json -w '%{http_code}' -X POST -H "Content-Type: application/json" -H "Cookie: $cookie" -d "$data" "$url" --max-time 8)
  else code=$(curl -s -o /tmp/r.json -w '%{http_code}' -X POST -H "Content-Type: application/json" -d "$data" "$url" --max-time 8); fi
  [ "$code" = "$expect" ] && ok "$desc (HTTP $code)" || fail "$desc" "Expected $expect got $code: $(head -c200 /tmp/r.json 2>/dev/null)"
}

# ── 1. Env ─────────────────────────────────────────────────
section "1. Environment"
require curl; require node; require npm
[ -d "$BACKEND/node_modules" ] && ok "backend node_modules" || { fail "backend deps" "cd backend && npm install"; exit 1; }
[ -d "$FRONTEND/node_modules" ] && ok "frontend node_modules" || skip "frontend node_modules (npm install needed — sandbox blocks registry)"
[ -f "$BACKEND/server.js" ] && ok "server.js present" || { fail "server.js" ""; exit 1; }
node --check "$BACKEND/server.js" 2>/dev/null && ok "server.js syntax OK" || fail "server.js syntax" "$(cat /tmp/syntax_err.log 2>/dev/null)"
echo "  Patches: $(ls "$BACKEND/patches/"*.js 2>/dev/null | wc -l) files"

# ── 2. Boot server ─────────────────────────────────────────
section "2. Server Boot"
rm -rf "$BACKEND/data"
mkdir -p "$BACKEND/data"

PORT=$PORT JWT_SECRET="verify-jwt-$(date +%s)" NODE_ENV=development nohup node "$BACKEND/server.js" > /tmp/verify-srv.log 2>&1 &
SERVER_PID=$!
echo "  Started PID $SERVER_PID"

READY=0
for i in 1 2 3 4 5 6 7 8; do
  sleep 3
  CODE=$(curl -s -o /dev/null -w '%{http_code}' "$API/auth/login" -X POST -H "Content-Type: application/json" -d '{}' --max-time 2 2>/dev/null)
  echo "  probe $i: HTTP $CODE"
  [ -n "$CODE" ] && [ "$CODE" != "000" ] && { READY=1; break; }
done

if [ $READY -eq 0 ]; then
  fail "Server start" "timed out"
  tail -30 /tmp/verify-srv.log
  kill $SERVER_PID 2>/dev/null
  exit 1
fi
ok "Server ready on port $PORT"

ADMIN_EMAIL=$(grep -oE "Email:  [a-z@.]+" /tmp/verify-srv.log | head -1 | awk '{print $2}')
ADMIN_PASS=$(grep -oE "Pass:   [a-z0-9]+" /tmp/verify-srv.log | head -1 | awk '{print $2}')
[ -n "$ADMIN_EMAIL" ] && ok "Admin email: $ADMIN_EMAIL" || fail "Admin email" ""
[ -n "$ADMIN_PASS" ]  && ok "Admin pass: $ADMIN_PASS" || fail "Admin pass" ""

# ── 3. Auth ─────────────────────────────────────────────────
section "3. Authentication"
LOGIN=$(curl -s -X POST -H "Content-Type: application/json" -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASS\"}" "$API/auth/login" --max-time 5)
TOKEN=$(echo "$LOGIN" | grep -oE '"token":"[^"]+"' | cut -d'"' -f4)
[ -n "$TOKEN" ] && ok "POST /api/auth/login -> JWT (${#TOKEN} chars)" || fail "Login" "$(echo $LOGIN | head -c200)"
COOKIE="bookme_token=$TOKEN"
test_post "POST /api/auth/login (wrong pass)" "$API/auth/login" "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"wrong\"}" "400"
test_get "GET /api/auth/me" "$API/auth/me" "200" "$COOKIE"
test_get "GET /api/auth/me (no token)" "$API/auth/me" "401"

# ── 4. Public ───────────────────────────────────────────────
section "4. Public Endpoints"
test_get "GET / (SPA)" "$BASE/" "200"
test_get "GET /login" "$BASE/login" "200"
test_get "GET /api/public/services" "$API/public/services" "200"
test_get "GET /api/public/booking-types" "$API/public/booking-types" "200"
test_get "GET /api/public/pages" "$API/public/pages" "200"
test_get "GET /api/public/team" "$API/public/team" "200"

# ── 5. 401 on protected ────────────────────────────────────
section "5. Protected = 401 (no token)"
for ep in "/api/pages" "/api/services" "/api/bookings" "/api/contacts" "/api/admins" "/api/settings" "/api/analytics/dashboard" "/api/integrations" "/api/crm/users" "/api/staff"; do
  test_get "GET $ep -> 401" "$BASE$ep" "401"
done

# ── 6. Pages CRUD ──────────────────────────────────────────
section "6. Landing Pages CRUD"
test_get "GET /api/pages" "$API/pages" "200" "$COOKIE"
CR=$(curl -s -X POST -H "Content-Type: application/json" -H "Cookie: $COOKIE" \
  -d '{"slug":"verify-test-pg","title":"Verify Page","is_published":true,"content":{"sections":[]}}' "$API/pages")
PID=$(echo "$CR" | grep -oE '"id":"[^"]+"' | head -1 | cut -d'"' -f4)
[ -n "$PID" ] && ok "POST /api/pages -> created" || fail "Create page" "$(echo $CR|head -c200)"
test_get "GET /api/pages/$PID" "$API/pages/$PID" "200" "$COOKIE"
test_get "GET /api/public/pages/verify-test-pg" "$API/public/pages/verify-test-pg" "200"
test_post "PUT /api/pages/$PID" "$API/pages/$PID" '{"title":"Renamed"}' "200" "$COOKIE"
DC=$(curl -s -o /dev/null -w '%{http_code}' -X DELETE -H "Cookie: $COOKIE" "$API/pages/$PID")
[ "$DC" = "200" ] && ok "DELETE page" || fail "DELETE page" "HTTP $DC"

# ── 7. Services ─────────────────────────────────────────────
section "7. Services"
test_get "GET /api/services" "$API/services" "200" "$COOKIE"
SC=$(curl -s -X POST -H "Content-Type: application/json" -H "Cookie: $COOKIE" \
  -d '{"name":"Verify Service","duration":30,"price":50,"description":"test","category":"General"}' "$API/services")
SID=$(echo "$SC" | grep -oE '"id":"[^"]+"' | head -1 | cut -d'"' -f4)
[ -n "$SID" ] && ok "POST /api/services -> created" || fail "Create service" "$(echo $SC|head -c200)"

# ── 8. Bookings & Slots ─────────────────────────────────────
section "8. Bookings & Slots"
test_get "GET /api/bookings" "$API/bookings" "200" "$COOKIE"
test_get "GET /api/public/slots?service_id=$SID&date=$(date +%Y-%m-%d)" "$API/public/slots?service_id=$SID&date=$(date +%Y-%m-%d)" "200"
test_get "GET /api/public/slots (missing svc)" "$API/public/slots?date=$(date +%Y-%m-%d)" "400"
test_post "POST /api/bookings" "$API/bookings" "{\"service_id\":\"$SID\",\"name\":\"Test\",\"email\":\"t@t.com\",\"date\":\"$(date +%Y-%m-%d)\"}" "400"

# ── 9. Settings ─────────────────────────────────────────────
section "9. Settings"
test_get "GET /api/settings" "$API/settings" "200" "$COOKIE"
test_post "PUT /api/settings" "$API/settings" '{"site_name":"Verify Test"}' "200" "$COOKIE"

# ── 10. Analytics ───────────────────────────────────────────
section "10. Analytics"
test_get "GET /api/analytics/dashboard" "$API/analytics/dashboard" "200" "$COOKIE"
test_get "GET /api/analytics/visits" "$API/analytics/visits" "200" "$COOKIE"

# ── 11. CRM Suite ───────────────────────────────────────────
section "11. CRM Suite"
for ep in "/api/crm/users" "/api/crm/contacts" "/api/crm/pipelines" "/api/crm/deals" \
           "/api/crm/segments" "/api/crm/campaigns" "/api/crm/automation" \
           "/api/crm/tags" "/api/crm/notes" "/api/crm/tasks" "/api/crm/insights" \
           "/api/crm/lifecycle" "/api/crm/activity"; do
  test_get "GET $ep" "$BASE$ep" "200" "$COOKIE"
done

# ── 12. E-commerce ──────────────────────────────────────────
section "12. E-commerce"
for ep in "/api/products" "/api/orders" "/api/cart" "/api/inventory" \
           "/api/coupons" "/api/reviews" "/api/wishlist" "/api/categories" \
           "/api/shipping" "/api/payments"; do
  test_get "GET $ep" "$BASE$ep" "200" "$COOKIE"
done

# ── 13. Marketing ───────────────────────────────────────────
section "13. Marketing"
for ep in "/api/campaigns" "/api/funnels" "/api/automations" \
           "/api/landing-pages" "/api/forms" "/api/email-templates" \
           "/api/drip-campaigns" "/api/sms-campaigns"; do
  test_get "GET $ep" "$BASE$ep" "200" "$COOKIE"
done

# ── 14. Communication ───────────────────────────────────────
section "14. Communication"
for ep in "/api/email-templates" "/api/email-logs" "/api/whatsapp/sessions" \
           "/api/whatsapp/messages" "/api/sms/logs" "/api/notifications" \
           "/api/push/subscriptions" "/api/chat/conversations"; do
  test_get "GET $ep" "$BASE$ep" "200" "$COOKIE"
done

# ── 15. Calendar / Scheduling ───────────────────────────────
section "15. Calendar & Scheduling"
for ep in "/api/calendar/events" "/api/calendar/availability" \
           "/api/scheduling/rules" "/api/scheduling/recurring" \
           "/api/staff" "/api/availability" "/api/holidays" "/api/timeoff"; do
  test_get "GET $ep" "$BASE$ep" "200" "$COOKIE"
done

# ── 16. Meetings ────────────────────────────────────────────
section "16. Meetings"
for ep in "/api/meetings" "/api/meetings/providers" "/api/meetings/recordings" \
           "/api/meetings/integrations" "/api/video-rooms" "/api/meetings/types"; do
  test_get "GET $ep" "$BASE$ep" "200" "$COOKIE"
done

# ── 17. Forms ───────────────────────────────────────────────
section "17. Forms & Wizards"
test_get "GET /api/forms" "$API/forms" "200" "$COOKIE"
test_get "GET /api/forms/templates" "$API/forms/templates" "200" "$COOKIE"
test_get "GET /api/wizards" "$API/wizards" "200" "$COOKIE"
test_get "GET /api/popups" "$API/popups" "200" "$COOKIE"

# ── 18. Integrations Hub ────────────────────────────────────
section "18. Integrations Hub"
test_get "GET /api/integrations" "$API/integrations" "200" "$COOKIE"
test_get "GET /api/integrations/available" "$API/integrations/available" "200" "$COOKIE"
test_get "GET /api/integrations/webhooks" "$API/integrations/webhooks" "200" "$COOKIE"

# ── 19. AI / Automation ────────────────────────────────────
section "19. AI & Automation"
for ep in "/api/ai/conversations" "/api/ai/training" "/api/ai/knowledge" \
           "/api/automation/rules" "/api/automation/logs"; do
  test_get "GET $ep" "$BASE$ep" "200" "$COOKIE"
done

# ── 20. SEO ─────────────────────────────────────────────────
section "20. SEO"
test_get "GET /robots.txt" "$BASE/robots.txt" "200"
test_get "GET /sitemap.xml" "$BASE/sitemap.xml" "200"

# ── 21. Security ────────────────────────────────────────────
section "21. Security Hardening"
test_post "POST /api/auth/login (SQLi)" "$API/auth/login" '{"email":"admin@bookme.local"; DROP TABLE admins;--","password":"x"}' "400"
test_post "POST /api/auth/login (XSS)" "$API/auth/login" '{"email":"<script>alert(1)</script>@test.com","password":"x"}' "400"
test_post "POST /api/auth/login (5KB)" "$API/auth/login" "{\"email\":\"$(python3 -c "print('A'*5000)")\",\"password\":\"x\"}" "400"

# ── 22. Uploads ─────────────────────────────────────────────
section "22. Uploads"
test_post "POST /api/upload (no file)" "$API/upload" '{}' "400" "$COOKIE"
test_post "POST /api/media/upload (no file)" "$API/media/upload" '{}' "400" "$COOKIE"

# ── 23. WebSocket ───────────────────────────────────────────
section "23. WebSocket"
if command -v node >/dev/null 2>&1; then
  WS_OUT=$(timeout 3 node -e "
const WS=require('$BACKEND/node_modules/ws');const ws=new WS('ws://localhost:$PORT/ws');let ok=false;ws.on('open',()=>{ok=true;ws.close();});ws.on('error',()=>process.exit(1));setTimeout(()=>{console.log(ok?'open':'timeout');process.exit(ok?0:1);},2000);" 2>&1)
  echo "$WS_OUT" | grep -q "open" && ok "WebSocket /ws connects" || fail "WebSocket" "$WS_OUT"
fi

# ── 24. Frontend Build ──────────────────────────────────────
section "24. Frontend Build"
cd "$FRONTEND"
if npm run build > /tmp/fe-build.log 2>&1; then
  ok "npm run build succeeded"
  [ -f "dist/index.html" ] && ok "dist/index.html" || fail "dist/index.html" ""
  [ -d "dist/assets" ] && ok "dist/assets" || fail "dist/assets" ""
  echo "  dist: $(du -sh dist 2>/dev/null | cut -f1)"
else
  fail "Frontend build" "$(tail -20 /tmp/fe-build.log)"
fi

# ── 25. Deployment artifacts ────────────────────────────────
section "25. Deployment Artifacts"
[ -f "$SCRIPT_DIR/nginx.conf" ] && ok "nginx.conf" || skip "nginx.conf missing"
[ -f "$SCRIPT_DIR/.env.example" ] && ok ".env.example" || skip ".env.example missing"
[ -f "$SCRIPT_DIR/docker-compose.yml" ] && ok "docker-compose.yml" || skip "docker-compose.yml missing"
[ -f "$SCRIPT_DIR/README.md" ] && ok "README.md" || skip "README missing"
[ -f "$BACKEND/deploy-setup.sh" ] && ok "deploy-setup.sh" || skip "deploy-setup.sh missing"

# ── 26. Server stability ────────────────────────────────────
section "26. Server Stability"
sleep 2
MEM=$(ps -o rss= -p $SERVER_PID 2>/dev/null | tr -d ' ' || echo 0)
MEM_MB=$((MEM / 1024))
[ "$MEM_MB" -lt 512 ] && ok "Memory: ${MEM_MB}MB" || echo "  Memory: ${MEM_MB}MB"

# ── Cleanup ─────────────────────────────────────────────────
kill $SERVER_PID 2>/dev/null
sleep 1
pkill -f "node.*server.js" 2>/dev/null

# ── Summary ─────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
TOTAL=$((PASS + FAIL + SKIP))
echo -e "  Tests run : ${BLUE}${TOTAL}${NC}"
echo -e "  ${GREEN}Passed    : $PASS${NC}"
echo -e "  ${RED}Failed    : $FAIL${NC}"
echo -e "  ${YELLOW}Skipped   : $SKIP${NC}"
if [ $FAIL -gt 0 ]; then
  echo -e "  ${RED}Failed tests:${NC}$FAILURES"
  echo -e "\n  ${RED}❌ VERIFICATION FAILED${NC}"
  exit 1
else
  echo -e "\n  ${GREEN}✅ ALL CHECKS PASSED${NC}"
fi
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
