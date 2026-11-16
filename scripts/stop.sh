#!/bin/bash

set -e

echo "=================================="
echo " Stopping Priorify Application"
echo "=================================="

docker compose stop

echo ""
echo "Priorify application stopped successfully!"