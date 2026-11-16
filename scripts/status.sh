#!/bin/bash

echo "=================================="
echo " Priorify Application Status"
echo "=================================="

docker compose ps

echo ""
echo "=================================="
echo " Container Health Details"
echo "=================================="

for container in priorify-backend priorify-frontend
do
    if docker ps --format '{{.Names}}' | grep -q "^${container}$"; then
        docker inspect --format='{{.Name}}: {{.State.Status}} | Health: {{if .State.Health}}{{.State.Health.Status}}{{else}}Not configured{{end}}' "$container"
    else
        echo "$container: Stopped or not created"
    fi
done