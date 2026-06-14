#!/bin/sh
set -e
echo "Running database migrations..."
node node_modules/typeorm/cli.js migration:run -d dist/shared/database/data-source.js
echo "Starting server..."
exec node dist/main
