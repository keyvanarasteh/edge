# Public npm / Bun Plan: `@tgstack/edge`

- **Source**: `packages/edge`
- **Tier**: 1 (Best standalone candidate)
- **Internal dependencies**: None

## Why publish
Zero-dependency edge HTTP toolkit: RFC 9457 problem responses, first-match router, CIDR + firewall-as-code, Cloudflare Access JWT verification, and `normalizeUrl` + SSRF guard. Useful for any edge/Bun HTTP service, not just Telegram.

## Publish checklist
- [ ] Write a dedicated `packages/edge/README.md` with usage examples for each export.
- [ ] Add `license` (`Apache-2.0`), `keywords`, `homepage`, and `description` in `tools/publish-prep.mjs`.
- [ ] Emit `dist/*.js` + `dist/*.d.ts` for Node/tsc compatibility alongside Bun.
- [ ] Set `publishConfig: { "registry": "https://registry.npmjs.org", "access": "public" }`.
- [ ] Verify `bun add` and `npm publish --dry-run`.
