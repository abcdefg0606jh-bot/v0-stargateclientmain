#!/usr/bin/env bash
set -euo pipefail

# StarNet Update Manifest Push Script
# Pushes signed update manifest to CDN

MANIFEST="${1:-manifest.json}"
SIGNATURE="${2:-manifest.json.sig}"

if [[ ! -f "$MANIFEST" ]]; then
    echo "Error: Manifest file not found: $MANIFEST"
    exit 1
fi

if [[ ! -f "$SIGNATURE" ]]; then
    echo "Error: Signature file not found: $SIGNATURE"
    exit 1
fi

CDN_API_KEY="${CDN_API_KEY:-}"
CDN_ENDPOINT="${CDN_ENDPOINT:-https://cdn.starnet.network/api/v1}"

if [[ -z "$CDN_API_KEY" ]]; then
    echo "Error: CDN_API_KEY environment variable is required"
    exit 1
fi

echo "StarNet Update Manifest Push"
echo "============================"
echo "Manifest: $MANIFEST"
echo "Endpoint: $CDN_ENDPOINT"
echo ""

# Upload manifest
echo "Uploading manifest..."
RESPONSE=$(curl -s -w "%{http_code}" \
    -X POST "${CDN_ENDPOINT}/update-manifest" \
    -H "Authorization: Bearer ${CDN_API_KEY}" \
    -H "Content-Type: application/json" \
    -F "manifest=@${MANIFEST}" \
    -F "signature=@${SIGNATURE}")

HTTP_CODE="${RESPONSE: -3}"
BODY="${RESPONSE:0:-3}"

if [[ "$HTTP_CODE" == "200" ]] || [[ "$HTTP_CODE" == "201" ]]; then
    echo "Upload successful!"
    echo "Response: $BODY"
else
    echo "Upload failed with HTTP $HTTP_CODE"
    echo "Response: $BODY"
    exit 1
fi

echo ""
echo "Manifest pushed successfully!"
