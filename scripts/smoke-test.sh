
#!/usr/bin/env bash
set -euo pipefail

URL="http://priorify-alb-1142854154.eu-north-1.elb.amazonaws.com/Homepage"

echo "Testing Priorify application..."

for attempt in $(seq 1 12); do
    if curl --fail --silent --show-error \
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
