/**
 * How a gateway hands identity to the workers behind it. Those workers have no public route
 * (`workers_dev: false`, no `routes`), so a request can only reach them through the gateway's service
 * binding, and the gateway always removes these headers from the client before it sets its own.
 * Ported from workers-lab `edge/trust.ts`; the header name is brand-neutral here.
 */
export const IDENTITY_HEADER = 'x-tgstack-identity';
export const REQUEST_ID_HEADER = 'x-request-id';

export function identityOf(req: Request): string | null {
  const v = req.headers.get(IDENTITY_HEADER);
  return v && v.length <= 320 ? v : null;
}

/** The Workers Rate Limiting binding (`ratelimits` in wrangler.jsonc) — structural, no CF import. */
export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

/** No binding (local dev without it) means no limit. */
export async function allowedByLimiter(limiter: RateLimiter | undefined, key: string): Promise<boolean> {
  if (!limiter) return true;
  return (await limiter.limit({ key })).success;
}
