#!/bin/bash

set -e

echo "=================================="
echo " Starting Priorify Application"
echo "=================================="

docker compose up -d --build

echo ""
echo "Checking container status..."
docker compose ps

echo ""
echo "Priorify application started!"
echo "Frontend: http://localhost:8080"
echo "Backend health: http://localhost:8080/api/health"
