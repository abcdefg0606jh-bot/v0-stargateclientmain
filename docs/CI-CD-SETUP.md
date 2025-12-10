# StarNet CI/CD Setup Guide

## Overview

This document describes the CI/CD pipeline for StarNet, including build, test, security, and release workflows.

## Workflows

### 1. CI Build & Test (`ci-build-test.yml`)

Triggers:
- Push to `main` or `develop` branches
- Pull requests to `main`

Jobs:
- **build-rust**: Builds and tests the Rust core
- **build-flutter**: Builds Flutter clients for Android, iOS, and Windows
- **build-web**: Builds the Next.js web client

### 2. Security (`security.yml`)

Triggers:
- Push to `main`
- Pull requests
- Daily schedule (03:00 UTC)

Jobs:
- **cargo-audit**: Rust dependency vulnerability scanning
- **dependency-scan**: Trivy vulnerability scanner
- **secret-scan**: Gitleaks secret detection
- **sast**: CodeQL static analysis
- **fuzz-test**: Weekly fuzzing (scheduled only)

### 3. Release (`release.yml`)

Triggers:
- Tag push matching `v*.*.*`
- Manual workflow dispatch

Jobs:
- **build-release**: Cross-platform release builds
- **create-release**: GitHub Release creation
- **update-manifest**: CDN manifest update

### 4. Integration (`integration.yml`)

Triggers:
- Pull requests to `main` (core changes)
- Manual dispatch

Jobs:
- **integration-tests**: SGN protocol tests with local testnet
- **e2e-tests**: Playwright end-to-end tests

## Required Secrets

Configure these in GitHub repository settings:

| Secret | Description |
|--------|-------------|
| `SIGNING_KEY` | Private key for binary signing (PEM format) |
| `CDN_API_KEY` | API key for CDN manifest upload |
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded Android keystore |
| `ANDROID_KEYSTORE_PASSWORD` | Android keystore password |
| `GITLEAKS_LICENSE` | Gitleaks enterprise license (optional) |

## Local Development

### Running Tests

\`\`\`bash
# Rust core tests
cd core && cargo test

# Flutter tests
cd client && flutter test

# Web tests
npm test

# Integration tests
./scripts/deploy-testnet.sh
npm run test:integration
\`\`\`

### Building Locally

\`\`\`bash
# Rust core
cd core && cargo build --release

# Flutter (Android)
cd client && flutter build apk --release

# Web
npm run build
\`\`\`

## Security Best Practices

1. **Never commit secrets** - Use GitHub Secrets or a secret manager
2. **Review dependencies** - Check cargo-audit and Trivy reports
3. **Sign all releases** - Use the signing script for all binaries
4. **Use TUF** - Update manifests are signed for secure updates

## Troubleshooting

### Build Failures

1. Check the workflow logs in GitHub Actions
2. Ensure all secrets are configured
3. Verify Rust/Flutter versions match requirements

### Security Alerts

1. Review the security report artifacts
2. Update vulnerable dependencies
3. Create a security issue for tracking

## Contact

For CI/CD issues, contact the DevOps team or open an issue.
