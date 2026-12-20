import { HttpError } from './http';
import { b64urlBytes, b64urlText } from './crypto';

/**
 * Cloudflare Access (Zero Trust): Access signs a JWT for every request it lets through and sends it in
 * `Cf-Access-Jwt-Assertion`. We check signature, issuer, audience and time ourselves, so a request that
 * reached the worker some other way does not get an identity. Ported from workers-lab `edge/access.ts`
 * (≡ FW-Invisibles); an injectable `fetchImpl` makes the JWKS fetch testable offline.
 */
export interface AccessConfig {
  /** e.g. `myteam.cloudflareaccess.com` */
  teamDomain: string;
  /** the application's AUD tag from the Zero Trust dashboard */
  aud: string;
}

export interface AccessIdentity {
  sub: string;
  email: string | null;
  country: string | null;
}

interface Jwk extends JsonWebKey { kid?: string }

const JWKS_TTL_MS = 10 * 60_000;
const jwksCache = new Map<string, { keys: Jwk[]; until: number }>();

/** Tests (and multi-team setups) can clear the cached JWKS documents. */
export function resetJwksCache(): void {
  jwksCache.clear();
}

async function keys(teamDomain: string, fetchImpl: typeof fetch): Promise<Jwk[]> {
  const hit = jwksCache.get(teamDomain);
  if (hit && hit.until > Date.now()) return hit.keys;
  const res = await fetchImpl(`https://${teamDomain}/cdn-cgi/access/certs`);
  if (!res.ok) throw new HttpError(503, 'Access keys unavailable');
  const body = (await res.json()) as { keys: Jwk[] };
  jwksCache.set(teamDomain, { keys: body.keys, until: Date.now() + JWKS_TTL_MS });
  return body.keys;
}

export async function verifyAccess(req: Request, cfg: AccessConfig, fetchImpl: typeof fetch = fetch): Promise<AccessIdentity> {
  if (!cfg.teamDomain || !cfg.aud) throw new HttpError(500, 'Access is not configured');
  const token = req.headers.get('cf-access-jwt-assertion');
  if (!token) throw new HttpError(401, 'Identity required');
  const [h, p, s] = token.split('.');
  if (!h || !p || !s) throw new HttpError(401, 'Malformed token');

  const header = JSON.parse(b64urlText(h)) as { alg?: string; kid?: string };
  const claims = JSON.parse(b64urlText(p)) as {
    iss?: string; aud?: string | string[]; exp?: number; nbf?: number; sub?: string; email?: string; country?: string;
  };
  if (header.alg !== 'RS256') throw new HttpError(401, 'Unexpected algorithm');

  const jwk = (await keys(cfg.teamDomain, fetchImpl)).find((k) => k.kid === header.kid);
  if (!jwk) throw new HttpError(401, 'Unknown signing key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, new Uint8Array(b64urlBytes(s)), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) throw new HttpError(401, 'Bad signature');

  const now = Math.floor(Date.now() / 1000);
  const auds = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (claims.iss !== `https://${cfg.teamDomain}`) throw new HttpError(401, 'Wrong issuer');
  if (!auds.includes(cfg.aud)) throw new HttpError(401, 'Wrong audience');
  if (!claims.exp || claims.exp < now) throw new HttpError(401, 'Token expired');
  if (claims.nbf && claims.nbf > now + 60) throw new HttpError(401, 'Token not yet valid');

  return { sub: claims.sub ?? '', email: claims.email ?? null, country: claims.country ?? null };
}
