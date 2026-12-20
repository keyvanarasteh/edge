/** Responses and request bodies shared by every worker. Errors are RFC 9457 problem documents.
 * Ported from workers-lab `edge/http.ts` (≡ FW-Invisibles `src/packages/edge`, byte-identical).
 */

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly headers: HeadersInit = {},
  ) {
    super(message);
  }
}

export function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  if (!headers.has('content-type')) headers.set('content-type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function problem(status: number, title: string, detail?: string, headers: HeadersInit = {}): Response {
  const h = new Headers(headers);
  h.set('content-type', 'application/problem+json');
  return json({ title, status, ...(detail ? { detail } : {}) }, { status, headers: h });
}

/** Reads a JSON body with a size cap, so a large body cannot exhaust the isolate. */
export async function readJson<T>(req: Request, maxBytes = 64 * 1024): Promise<T> {
  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > maxBytes) throw new HttpError(413, 'Body too large');
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, 'Body too large');
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new HttpError(400, 'Body is not valid JSON');
  }
}

export function toResponse(err: unknown): Response {
  if (err instanceof HttpError) return problem(err.status, err.message, undefined, err.headers);
  console.error(JSON.stringify({ level: 'error', msg: 'unhandled', error: String(err) }));
  return problem(500, 'Internal error');
}
