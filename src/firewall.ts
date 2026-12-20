import { inAnyCidr } from './cidr';

/**
 * The wall as code. Rules are read top to bottom; the first terminal rule wins.
 * `log` rules never stop the walk. When nothing matches the verdict is `block`: the list must end with its own default.
 * Ported verbatim from workers-lab `edge/firewall.ts`.
 */
export type Action = 'allow' | 'block' | 'access' | 'log';

/** What the edge knows about a request before any code of ours has run. */
export interface RequestFacts {
  ip: string;
  country: string;
  asn: number;
  colo: string;
  method: string;
  host: string;
  path: string;
  userAgent: string;
  tlsVersion: string;
  httpProtocol: string;
  botScore: number | null;
}

export type Matcher = (f: RequestFacts) => boolean;

export interface FirewallRule {
  id: string;
  description: string;
  action: Action;
  when: Matcher;
}

export interface Verdict {
  action: Exclude<Action, 'log'>;
  rule: string;
  logged: string[];
}

/** The Workers runtime attaches `cf` to requests; the standard `Request` type does not know it. */
type CfRequest = Request & {
  cf?: {
    country?: string; asn?: number; colo?: string; tlsVersion?: string; httpProtocol?: string;
    botManagement?: { score?: number };
  };
};

export function facts(req: Request): RequestFacts {
  const cf = (req as CfRequest).cf ?? {};
  const url = new URL(req.url);
  return {
    ip: req.headers.get('cf-connecting-ip') ?? '',
    country: String(cf.country ?? 'XX'),
    asn: Number(cf.asn ?? 0),
    colo: String(cf.colo ?? 'local'),
    method: req.method,
    host: url.hostname,
    path: url.pathname,
    userAgent: req.headers.get('user-agent') ?? '',
    tlsVersion: String(cf.tlsVersion ?? ''),
    httpProtocol: String(cf.httpProtocol ?? ''),
    botScore: cf.botManagement?.score ?? null,
  };
}

const under = (path: string, prefix: string) =>
  path === prefix || path.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`);

/** Matchers, named so a rule reads like the sentence it stands for. */
export const when = {
  always: (): Matcher => () => true,
  ipIn: (cidrs: readonly string[]): Matcher => (f) => inAnyCidr(f.ip, cidrs),
  country: (codes: readonly string[]): Matcher => (f) => codes.includes(f.country),
  asn: (asns: readonly number[]): Matcher => (f) => asns.includes(f.asn),
  path: (...prefixes: string[]): Matcher => (f) => prefixes.some((p) => under(f.path, p)),
  method: (...methods: string[]): Matcher => (f) => methods.includes(f.method),
  userAgent: (re: RegExp): Matcher => (f) => re.test(f.userAgent),
  botScoreBelow: (n: number): Matcher => (f) => f.botScore !== null && f.botScore < n,
  not: (m: Matcher): Matcher => (f) => !m(f),
  all: (...ms: Matcher[]): Matcher => (f) => ms.every((m) => m(f)),
  any: (...ms: Matcher[]): Matcher => (f) => ms.some((m) => m(f)),
};

export function evaluate(rules: readonly FirewallRule[], f: RequestFacts): Verdict {
  const logged: string[] = [];
  for (const r of rules) {
    if (!r.when(f)) continue;
    if (r.action === 'log') {
      logged.push(r.id);
      continue;
    }
    return { action: r.action, rule: r.id, logged };
  }
  return { action: 'block', rule: 'implicit-deny', logged };
}

/** Comma-separated var → list, ignoring blanks. */
export const list = (value: string | undefined) =>
  (value ?? '').split(',').map((s) => s.trim()).filter(Boolean);
