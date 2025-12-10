#!/usr/bin/env bash
set -euo pipefail

# StarNet Binary Signing Script
# Usage: ./sign-binaries.sh <key-file> <file1> [file2] ...

KEY_FILE="${1:-}"
shift || true

if [[ -z "$KEY_FILE" ]]; then
    echo "Error: Signing key file is required"
    echo "Usage: $0 <key-file> <file1> [file2] ..."
    exit 1
fi

if [[ ! -f "$KEY_FILE" ]]; then
    echo "Error: Key file not found: $KEY_FILE"
    exit 1
fi

echo "StarNet Binary Signing"
echo "======================"
echo "Key: $KEY_FILE"
echo ""

for file in "$@"; do
    if [[ -f "$file" ]]; then
        echo "Signing: $file"
        
        # Generate SHA-256 hash
        HASH=$(sha256sum "$file" | cut -d' ' -f1)
        echo "  SHA256: $HASH"
        
        # Sign the file
        openssl dgst -sha256 -sign "$KEY_FILE" -out "${file}.sig" "$file"
        
        # Verify signature
        if openssl dgst -sha256 -verify <(openssl pkey -in "$KEY_FILE" -pubout) -signature "${file}.sig" "$file" > /dev/null 2>&1; then
            echo "  Signature: OK"
        else
            echo "  Signature: FAILED"
            exit 1
        fi
        
        echo ""
    else
        echo "Warning: File not found: $file"
    fi
done

echo "Signing complete!"
