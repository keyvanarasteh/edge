/**
 * @tgstack/edge — worker-safe HTTP edge kit: RFC 9457 errors, a first-match router,
 * CIDR math, a firewall-as-code evaluator, Cloudflare Access verification, URL
 * normalization + SSRF guard. Zero dependencies, no Cloudflare imports (the
 * Workers types fit structurally).
 *
 * Ported from workers-lab `workers-engine/src/edge/` (byte-identical to FW-Invisibles
 * `src/packages/edge` except the identity-header name); `url.ts` exists only in workers-lab.
 */
export const NAME = "@tgstack/edge";
export const VERSION = "0.1.0";

export { HttpError, json, problem, readJson, toResponse } from './http';
export { Router, type Handler, type Executor } from './router';
export { parseIp, inCidr, inAnyCidr, PRIVATE_CIDRS, type ParsedIp } from './cidr';
export { evaluate, facts, list, when, type Action, type FirewallRule, type Matcher, type RequestFacts, type Verdict } from './firewall';
export { verifyAccess, resetJwksCache, type AccessConfig, type AccessIdentity } from './access';
export { b64urlBytes, b64urlText, hex, hmacSha256, safeEqual, sha256Hex } from './crypto';
export { IDENTITY_HEADER, REQUEST_ID_HEADER, identityOf, type RateLimiter, allowedByLimiter } from './trust';
export { isPublicTarget, normalizeUrl } from './url';
export { log, errorText } from './log';
