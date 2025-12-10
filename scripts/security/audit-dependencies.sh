#!/usr/bin/env bash
# =====================================================
# StarNet Dependency Audit Script
# =====================================================
# Comprehensive security audit for all dependencies
# =====================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
OUTPUT_DIR="${PROJECT_ROOT}/security-reports"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "=========================================="
echo "StarNet Security Audit"
echo "=========================================="
echo "Timestamp: $TIMESTAMP"
echo "Project: $PROJECT_ROOT"
echo ""

# Create output directory
mkdir -p "$OUTPUT_DIR"

# Summary counters
CRITICAL_COUNT=0
HIGH_COUNT=0
MEDIUM_COUNT=0
LOW_COUNT=0

# Function to log with color
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# ─────────────────────────────────────────────────────
# NPM/PNPM Audit
# ─────────────────────────────────────────────────────
audit_npm() {
    log_info "Running NPM dependency audit..."
    
    cd "$PROJECT_ROOT"
    
    AUDIT_FILE="$OUTPUT_DIR/npm-audit-$TIMESTAMP.json"
    
    if command -v pnpm &> /dev/null; then
        pnpm audit --json > "$AUDIT_FILE" 2>/dev/null || true
    elif command -v npm &> /dev/null; then
        npm audit --json > "$AUDIT_FILE" 2>/dev/null || true
    else
        log_error "Neither pnpm nor npm found!"
        return 1
    fi
    
    # Parse results
    if [[ -f "$AUDIT_FILE" ]]; then
        if command -v jq &> /dev/null; then
            VULN_COUNT=$(jq '.metadata.vulnerabilities // {} | add // 0' "$AUDIT_FILE" 2>/dev/null || echo "0")
            log_info "Found $VULN_COUNT vulnerabilities in NPM packages"
        fi
    fi
    
    log_info "NPM audit report saved to: $AUDIT_FILE"
}

# ─────────────────────────────────────────────────────
# License Compliance Check
# ─────────────────────────────────────────────────────
check_licenses() {
    log_info "Checking dependency licenses..."
    
    LICENSE_FILE="$OUTPUT_DIR/licenses-$TIMESTAMP.txt"
    
    cd "$PROJECT_ROOT"
    
    # List all licenses (requires license-checker)
    if command -v npx &> /dev/null; then
        npx license-checker --summary > "$LICENSE_FILE" 2>/dev/null || {
            log_warn "license-checker not available, skipping license check"
            return 0
        }
    fi
    
    # Check for problematic licenses
    COPYLEFT_LICENSES=("GPL" "LGPL" "AGPL" "CC-BY-SA")
    
    for license in "${COPYLEFT_LICENSES[@]}"; do
        if grep -qi "$license" "$LICENSE_FILE" 2>/dev/null; then
            log_warn "Found potentially restrictive license: $license"
        fi
    done
    
    log_info "License report saved to: $LICENSE_FILE"
}

# ─────────────────────────────────────────────────────
# Secret Scanning
# ─────────────────────────────────────────────────────
scan_secrets() {
    log_info "Scanning for exposed secrets..."
    
    SECRETS_FILE="$OUTPUT_DIR/secrets-scan-$TIMESTAMP.txt"
    
    cd "$PROJECT_ROOT"
    
    # Patterns to search for
    PATTERNS=(
        "password\s*[:=]"
        "api[_-]?key\s*[:=]"
        "secret[_-]?key\s*[:=]"
        "private[_-]?key"
        "BEGIN RSA PRIVATE KEY"
        "BEGIN EC PRIVATE KEY"
        "AKIA[0-9A-Z]{16}"  # AWS Access Key
        "sk_live_[a-zA-Z0-9]+"  # Stripe Live Key
    )
    
    echo "Secret Scan Results - $TIMESTAMP" > "$SECRETS_FILE"
    echo "=================================" >> "$SECRETS_FILE"
    
    FOUND_SECRETS=0
    
    for pattern in "${PATTERNS[@]}"; do
        MATCHES=$(grep -rniE "$pattern" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.json" --include="*.env*" . 2>/dev/null | grep -v node_modules | grep -v ".git" || true)
        
        if [[ -n "$MATCHES" ]]; then
            echo "" >> "$SECRETS_FILE"
            echo "Pattern: $pattern" >> "$SECRETS_FILE"
            echo "$MATCHES" >> "$SECRETS_FILE"
            FOUND_SECRETS=$((FOUND_SECRETS + 1))
        fi
    done
    
    if [[ $FOUND_SECRETS -gt 0 ]]; then
        log_warn "Found $FOUND_SECRETS potential secret patterns!"
    else
        log_info "No obvious secrets found"
    fi
    
    log_info "Secret scan saved to: $SECRETS_FILE"
}

# ─────────────────────────────────────────────────────
# Outdated Dependencies Check
# ─────────────────────────────────────────────────────
check_outdated() {
    log_info "Checking for outdated dependencies..."
    
    OUTDATED_FILE="$OUTPUT_DIR/outdated-$TIMESTAMP.txt"
    
    cd "$PROJECT_ROOT"
    
    if command -v pnpm &> /dev/null; then
        pnpm outdated > "$OUTDATED_FILE" 2>/dev/null || true
    elif command -v npm &> /dev/null; then
        npm outdated > "$OUTDATED_FILE" 2>/dev/null || true
    fi
    
    log_info "Outdated packages report saved to: $OUTDATED_FILE"
}

# ─────────────────────────────────────────────────────
# Generate Summary Report
# ─────────────────────────────────────────────────────
generate_summary() {
    log_info "Generating summary report..."
    
    SUMMARY_FILE="$OUTPUT_DIR/security-summary-$TIMESTAMP.md"
    
    cat > "$SUMMARY_FILE" << EOF
# StarNet Security Audit Summary

**Generated:** $(date -u +"%Y-%m-%d %H:%M:%S UTC")

## Audit Results

| Category | Status |
|----------|--------|
| NPM Dependencies | See npm-audit-$TIMESTAMP.json |
| License Compliance | See licenses-$TIMESTAMP.txt |
| Secret Scanning | See secrets-scan-$TIMESTAMP.txt |
| Outdated Packages | See outdated-$TIMESTAMP.txt |

## Recommendations

1. Review all HIGH and CRITICAL vulnerabilities immediately
2. Update outdated dependencies with security patches
3. Investigate any potential secret exposures
4. Review license compliance for legal issues

## Next Steps

- [ ] Address critical vulnerabilities
- [ ] Update vulnerable dependencies
- [ ] Rotate any exposed credentials
- [ ] Schedule follow-up audit

---
*Report generated by StarNet Security Audit Script*
EOF

    log_info "Summary saved to: $SUMMARY_FILE"
}

# ─────────────────────────────────────────────────────
# Main Execution
# ─────────────────────────────────────────────────────
main() {
    audit_npm
    check_licenses
    scan_secrets
    check_outdated
    generate_summary
    
    echo ""
    echo "=========================================="
    echo "Security Audit Complete!"
    echo "=========================================="
    echo "Reports saved to: $OUTPUT_DIR"
    echo ""
    
    # List generated files
    ls -la "$OUTPUT_DIR"/*"$TIMESTAMP"* 2>/dev/null || true
}

main "$@"
