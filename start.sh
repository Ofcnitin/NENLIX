#!/bin/sh
set -e
cd "$(dirname "$0")"
[ -f .env.backend ] || cp .env.backend.example .env.backend
docker compose up --build -d
echo 'Nami is running at http://localhost:8080'
