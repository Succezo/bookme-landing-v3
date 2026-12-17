#!/bin/bash
# ============================================================
#  BookMe Landing Platform - ONE-CLICK INSTALLER
#  Works on: Windows (WSL/Git Bash), macOS, Linux, VPS, Cloud
#  Zero coding knowledge required.
# ============================================================
set -e
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'
clear
echo -e "${CYAN}${BOLD}"
cat << 'BANNER'
============================================================
  BookMe Landing Page Platform
  Landing Pages - Smart Booking - WhatsApp - Chat
  Universal Installer - Zero Configuration
============================================================
BANNER
echo -e "${NC}"

# ── Step 1: Check Node.js
echo
echo -e "${BLUE}[1/5] Checking Node.js...${NC}"
if ! command -v node &> /dev/null; then
  echo -e "  ${YELLOW}Node.js not found.${NC}"
  echo -e "  Please install Node.js 22+ from https://nodejs.org"
  exit 1
fi
NODE_VERSION=$(node -v)
echo -e "  ${GREEN}Node.js $NODE_VERSION detected${NC}"

# ── Step 2: Install dependencies
echo
echo -e "${BLUE}[2/5] Installing backend dependencies...${NC}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/backend"
npm install --production 2>&1 | tail -3
echo -e "  ${GREEN}Backend ready${NC}"

echo -e "${BLUE}[3/5] Installing frontend dependencies...${NC}"
cd "$SCRIPT_DIR/frontend"
npm install 2>&1 | tail -3
echo -e "  ${GREEN}Frontend ready${NC}"

# ── Step 4: Build frontend
echo
echo -e "${BLUE}[4/5] Building frontend...${NC}"
cd "$SCRIPT_DIR/frontend"
npm run build 2>&1 | tail -3
echo -e "  ${GREEN}Frontend built${NC}"

# ── Step 5: Generate credentials and config
echo
echo -e "${BLUE}[5/5] Generating configuration...${NC}"
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
ADMIN_PASS=$(node -e "console.log(require('crypto').randomBytes(12).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 10))")
ADMIN_EMAIL="admin@bookme.local"
APP_URL="http://localhost:3001"
APP_NAME="My Business"
if [ -f /dev/tty ]; then
  read -p "Business name [$APP_NAME]: " input; APP_NAME=${input:-$APP_NAME}
  read -p "Admin email [$ADMIN_EMAIL]: " input; ADMIN_EMAIL=${input:-$ADMIN_EMAIL}
  read -p "Your domain/URL [$APP_URL]: " input; APP_URL=${input:-$APP_URL}
fi

cd "$SCRIPT_DIR/backend"
mkdir -p data/uploads data/backups logs
cat > .env << EOF
PORT=3001
NODE_ENV=production
JWT_SECRET=${JWT_SECRET}
BOOKME_DATA_DIR=./data
APP_NAME=${APP_NAME}
APP_URL=${APP_URL}
ADMIN_EMAIL=${ADMIN_EMAIL}
DEFAULT_TIMEZONE=UTC
DEFAULT_LANGUAGE=en
DEFAULT_CURRENCY=USD
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM_NAME=${APP_NAME}
SMTP_FROM_EMAIL=noreply@mydomain.com
WA_API_URL=https://graph.facebook.com/v17.0
WA_PHONE_ID=
WA_BUSINESS_ID=
WA_TOKEN=
WA_VERIFY_TOKEN=
WA_APP_SECRET=
EOF

cat > ecosystem.config.js << 'ECOSYS'
module.exports = {
  apps: [{
    name: 'bookme-landing',
    script: './server.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    env: { NODE_ENV: 'production', PORT: 3001 },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
  }]
};
ECOSYS

echo
echo -e "${GREEN}${BOLD}============================================================${NC}"
echo -e "${GREEN}${BOLD}  INSTALLATION COMPLETE!${NC}"
echo -e "${GREEN}${BOLD}============================================================${NC}"
echo
echo -e "  Admin Login:  ${ADMIN_EMAIL}"
echo -e "  Admin Pass:   ${ADMIN_PASS}"
echo -e "  Server URL:   http://localhost:3001"
echo -e "  Setup Wizard: http://localhost:3001/setup"
echo
echo -e "${YELLOW}  Save the admin password above! Change it after first login.${NC}"
echo
echo -e "${BOLD}How to start:${NC}"
echo -e "  Development:  cd backend && npm start"
echo -e "  Production:   cd backend && pm2 start ecosystem.config.js"
echo -e "  Docker:       docker-compose up -d"
echo
echo -e "${BOLD}Next steps:${NC}"
echo -e "  1. Open http://localhost:3001/setup to complete setup"
echo -e "  2. Configure email (SMTP) in Admin Panel > Settings"
echo -e "  3. Add WhatsApp API in Admin Panel > Integrations"
echo -e "  4. Customize your landing page via drag-and-drop editor"
echo -e "  5. Set up services, schedules, and booking rules"
echo -e "  6. Publish and share your page!"
echo
echo -e "${GREEN}Happy booking!${NC}"
echo
