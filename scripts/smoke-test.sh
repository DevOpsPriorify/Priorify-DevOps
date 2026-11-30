
#!/usr/bin/env bash
set -euo pipefail

URL="https://db0abki5klljb.cloudfront.net/Homepage"

echo "Testing Priorify application..."

for attempt in $(seq 1 12); do
    if curl --fail --silent --show-error \
        --proto '=https' \
        --proto-redir '=https' \
        --location \
        --connect-timeout 10 \
        --max-time 20 \
        "$URL" -o /dev/null; then
        echo "SMOKE_TEST_PASSED"
        exit 0
    fi

    echo "Attempt $attempt failed. Retrying in 5 seconds..."
    sleep 5
done

echo "SMOKE_TEST_FAILED"
exit 1
