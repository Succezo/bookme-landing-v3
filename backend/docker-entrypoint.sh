#!/bin/sh
# BookMe Backend — Docker entrypoint
# Creates data directory, ensures .env exists, starts server

set -e

DATA_DIR="${BOOKME_DATA_DIR:-/app/data}"
mkdir -p "$DATA_DIR"

# Warn if JWT_SECRET is still the default
if [ "$JWT_SECRET" = "change-me-in-production" ] || [ "$JWT_SECRET" = "" ]; then
  echo "WARNING: JWT_SECRET is not set. Generate one with:"
  echo "  node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\""
  echo "Then add it to your .env or docker-compose.yml"
  echo "Continuing with insecure default — DO NOT USE IN PRODUCTION"
fi

echo "Starting BookMe API on port ${PORT:-3001}..."
exec node server.js
