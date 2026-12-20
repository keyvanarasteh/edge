import { problem, toResponse } from './http';

/** The execution context a handler gets; the Workers runtime's `ExecutionContext`
 * satisfies it structurally — no Cloudflare import needed. */
export interface Executor {
  waitUntil(promise: Promise<unknown>): void;
}

/** A route handler: the request, the worker's bindings, the execution context and the path parameters. */
export type Handler<E> = (
  req: Request,
  env: E,
  ctx: Executor,
  params: Record<string, string>,
) => Response | Promise<Response>;

interface Route<E> {
  method: string;
  parts: string[];
  handler: Handler<E>;
}

const split = (path: string) => path.split('/').filter(Boolean);

/** `/a/:id/*` — `:name` takes one segment, a final `*` takes the rest. */
function match(pattern: string[], parts: string[]): Record<string, string> | null {
  const params: Record<string, string> = {};
  for (let i = 0; i < pattern.length; i++) {
    const p = pattern[i]!;
    if (p === '*' && i === pattern.length - 1) {
      params['*'] = parts.slice(i).join('/');
      return params;
    }
    const part = parts[i];
    if (part === undefined) return null;
    if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(part);
    else if (p !== part) return null;
  }
  return pattern.length === parts.length ? params : null;
}

/** Small first-match router. 404 when no path matches, 405 when the path matches with another method. */
export class Router<E> {
  private readonly routes: Route<E>[] = [];

  on(method: string, path: string, handler: Handler<E>): this {
    this.routes.push({ method, parts: split(path), handler });
    return this;
  }
  get(path: string, h: Handler<E>) { return this.on('GET', path, h); }
  post(path: string, h: Handler<E>) { return this.on('POST', path, h); }
  delete(path: string, h: Handler<E>) { return this.on('DELETE', path, h); }
  all(path: string, h: Handler<E>) { return this.on('*', path, h); }

  async handle(req: Request, env: E, ctx: Executor): Promise<Response> {
    const parts = split(new URL(req.url).pathname);
    let pathSeen = false;
    for (const r of this.routes) {
      const params = match(r.parts, parts);
      if (!params) continue;
      pathSeen = true;
      const ok = r.method === '*' || r.method === req.method || (r.method === 'GET' && req.method === 'HEAD');
      if (!ok) continue;
      try {
        return await r.handler(req, env, ctx, params);
      } catch (err) {
        return toResponse(err);
      }
    }
    return pathSeen ? problem(405, 'Method not allowed') : problem(404, 'Not found');
  }
}
