# StarNet Automation Guide

## Overview

This document describes the complete CI/CD and automation infrastructure for StarNet.

## Workflows

### 1. CI Build & Test (`ci-build-test.yml`)

**Triggers:**
- Push to `main` or `develop` branches
- Pull requests to `main`
- Manual dispatch

**Jobs:**
| Job | Description | Duration |
|-----|-------------|----------|
| `lint` | ESLint + TypeScript check | ~2 min |
| `test` | Unit tests with coverage | ~3 min |
| `build-web` | Production build | ~5 min |

**Artifacts:**
- `web-build-{sha}` - Production build bundle
- `coverage-report` - Test coverage data

---

### 2. Security (`security.yml`)

**Triggers:**
- Push to `main`
- Pull requests
- Daily at 03:00 UTC
- Manual dispatch

**Jobs:**
| Job | Description | Tool |
|-----|-------------|------|
| `dependency-audit` | Check for vulnerable packages | pnpm audit |
| `secret-scan` | Detect leaked secrets | Gitleaks |
| `codeql-analysis` | Static code analysis | CodeQL |
| `trivy-scan` | Filesystem vulnerability scan | Trivy |

**Artifacts:**
- `dependency-audit-report` - JSON audit results
- `trivy-security-report` - SARIF format results

---

### 3. Release (`release.yml`)

**Triggers:**
- Tag push matching `v*.*.*`
- Manual dispatch with version input

**Jobs:**
| Job | Description |
|-----|-------------|
| `build-release` | Build production artifacts |
| `sign-release` | Sign binaries with SIGNING_KEY |
| `generate-changelog` | Auto-generate release notes |
| `create-release` | Create GitHub Release |
| `update-manifest` | Push manifest to CDN |

**Required Secrets:**
\`\`\`
SIGNING_KEY          - PEM private key for signing
CDN_API_KEY          - API key for CDN uploads
\`\`\`

---

### 4. Integration Tests (`integration.yml`)

**Triggers:**
- Pull requests to `main` (core changes)
- Weekly on Monday at 06:00 UTC
- Manual dispatch

**Jobs:**
| Job | Description |
|-----|-------------|
| `e2e-tests` | Playwright browser tests |
| `sgn-protocol-tests` | SGN protocol unit tests |
| `crypto-tests` | Cryptographic operations |

---

### 5. Monitoring (`monitoring.yml`)

**Triggers:**
- Every 15 minutes (scheduled)
- Manual dispatch

**Jobs:**
| Job | Description |
|-----|-------------|
| `health-check` | Check production site status |
| `dependency-updates` | Check for outdated packages |

---

## Required Secrets

Configure these in GitHub repository settings (Settings > Secrets > Actions):

| Secret | Required | Description |
|--------|----------|-------------|
| `SIGNING_KEY` | Release | PEM private key for binary signing |
| `CDN_API_KEY` | Release | API key for CDN manifest upload |
| `GITLEAKS_LICENSE` | Optional | Gitleaks enterprise license |
| `MONITORING_WEBHOOK` | Optional | Webhook for monitoring alerts |

### Generating Signing Key

\`\`\`bash
# Generate ECDSA P-256 key pair
openssl ecparam -name prime256v1 -genkey -noout -out signing-key.pem
openssl ec -in signing-key.pem -pubout -out signing-key-pub.pem

# Store private key as GitHub secret
cat signing-key.pem | base64 | pbcopy  # Copy to clipboard
\`\`\`

---

## Scripts

### Security Audit

\`\`\`bash
# Run comprehensive security audit
./scripts/security/audit-dependencies.sh

# Reports saved to ./security-reports/
\`\`\`

### Binary Signing

\`\`\`bash
# Sign release binaries
./scripts/sign-binaries.sh /path/to/key.pem file1 file2 ...
\`\`\`

### Manifest Generation

\`\`\`bash
# Generate update manifest
python3 scripts/generate-manifest.py \
  --version v1.0.0 \
  --artifacts ./release/ \
  --output manifest.json
\`\`\`

### Deploy Testnet

\`\`\`bash
# Start local testnet for testing
NUM_NODES=5 ./scripts/deploy-testnet.sh
\`\`\`

---

## Moderation Pipeline

The content moderation system uses ML + human-in-loop review:

\`\`\`
Report → Rule Filter → ML Classifier → Decision Engine → Action
                              ↓
                    (if medium confidence)
                              ↓
                     Human Review Queue
\`\`\`

### Configuration

\`\`\`python
# Confidence thresholds
AUTO_ACTION_THRESHOLD = 0.85    # Auto-act if confidence > 85%
MANUAL_REVIEW_THRESHOLD = 0.5   # Escalate if 50% < confidence < 85%
\`\`\`

### Running Locally

\`\`\`bash
cd scripts/moderation
python3 pipeline.py
\`\`\`

---

## Dependabot

Automated dependency updates are configured in `.github/dependabot.yml`:

- **NPM packages:** Weekly on Monday 09:00 UTC
- **GitHub Actions:** Weekly on Monday

Updates are grouped:
- `production-deps` - Runtime dependencies
- `dev-deps` - Development dependencies

---

## Code Owners

Code ownership is defined in `.github/CODEOWNERS`:

| Path | Owners |
|------|--------|
| `/lib/starnet/core/` | @starnet-security |
| `/components/` | @starnet-ui |
| `/.github/` | @starnet-devops |
| `/docs/` | @starnet-docs |

---

## Troubleshooting

### Build Failures

1. Check workflow logs in Actions tab
2. Verify all secrets are configured
3. Check Node.js/pnpm versions

### Security Alerts

1. Review artifacts in failed workflow
2. Update vulnerable dependencies
3. Create tracking issue if needed

### Release Issues

1. Verify tag format matches `v*.*.*`
2. Check SIGNING_KEY is valid PEM
3. Verify CDN_API_KEY permissions

---

## Contact

- **DevOps Issues:** Create issue with `ci` label
- **Security Issues:** Email security@starnet.network
- **Documentation:** Create issue with `docs` label
