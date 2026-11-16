#!/bin/bash

set -e

echo "=================================="
echo " Priorify Application Logs"
echo "=================================="

if [ -n "$1" ]; then
    docker compose logs -f "$1"
else
    docker compose logs -f
fi