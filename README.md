<p align="center">
  <img src="assets/cover.png" alt="@tgstack/edge" width="100%" />
</p>
<!-- COVER_IMAGE_PROMPT: Apple-style minimalist product hero cover (16:9, 1600x900) on a pure #000000 black background: small crisp eyebrow "EDGE HTTP" above a bold tight-tracked #F5F5F7 SF Pro sans-serif title "@tgstack/edge", and below it a minimalist vector network prism and CIDR shield outline in crisp white hairlines and #0071E3 Apple blue accent, ultra-clean Apple keynote aesthetic -->

# @tgstack/edge

[![PR checks](https://github.com/keyvanarasteh/edge/actions/workflows/pr.yml/badge.svg)](https://github.com/keyvanarasteh/edge/actions/workflows/pr.yml)
[![Publish](https://github.com/keyvanarasteh/edge/actions/workflows/publish.yml/badge.svg)](https://github.com/keyvanarasteh/edge/actions/workflows/publish.yml)
[![npm](https://img.shields.io/npm/v/@tgstack/edge.svg)](https://www.npmjs.com/package/@tgstack/edge)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![GitHub](https://img.shields.io/github/stars/keyvanarasteh/edge?style=flat)](https://github.com/keyvanarasteh/edge)

Zero-dependency edge HTTP kit: RFC 9457 problem responses, first-match router, CIDR firewall-as-code, Cloudflare Access JWT, and SSRF guard.

## Why

Edge Workers and Bun HTTP services repeatedly reimplement problem+json errors, IP/CIDR allowlists, Cloudflare Access JWT checks, and SSRF-safe URL normalization. @tgstack/edge packages them into one WebCrypto-only toolkit.

## Install

```bash
bun add @tgstack/edge
# or
npm install @tgstack/edge
```

## Abilities

| Module / Feature | Description |
| --- | --- |
| `RFC 9457 Problems` | Structured application/problem+json error responses |
| `Router` | Lightweight first-match HTTP request router |
| `CIDR Firewall` | IPv4/IPv6 CIDR matching and firewall-as-code rules |
| `Cloudflare Access` | Zero-dep CF Access JWT verification via WebCrypto |
| `SSRF Guard` | normalizeUrl + private/loopback/metadata IP blocking |

## Development

```bash
bun install
bun run typecheck
bun run test
bun run build
```

## Publishing

```bash
npm login
npm publish --access public
```

Or trigger the **Publish Package** GitHub Actions workflow (`.github/workflows/publish.yml`) with npm Trusted Publishing (OIDC) or `NPM_TOKEN`.

## License

Apache-2.0 License. See [LICENSE](LICENSE).
