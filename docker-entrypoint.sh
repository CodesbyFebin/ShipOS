#!/bin/sh
# Seeds the SQLite database from the schema snapshot baked into the image,
# then starts the Next.js standalone server.
set -e

DB_PATH="${DATABASE_URL#file:}"
DB_PATH="${DB_PATH#//}"

if [ ! -f "$DB_PATH" ]; then
  echo "shipos: seeding database at $DB_PATH"
  mkdir -p "$(dirname "$DB_PATH")"
  cp /app/db/template.db "$DB_PATH"
fi

exec bun .next/standalone/server.js
