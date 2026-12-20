import { describe, expect, it } from "vitest";
import {
  HttpError, json, problem, readJson, toResponse, Router,
  parseIp, inCidr, inAnyCidr, PRIVATE_CIDRS,
  evaluate, facts, list, when, type RequestFacts,
  verifyAccess, resetJwksCache,
  b64urlBytes, b64urlText, hex, hmacSha256, safeEqual, sha256Hex,
  identityOf, IDENTITY_HEADER, allowedByLimiter,
  isPublicTarget, normalizeUrl,
} from "../src/index";

const CTX = { waitUntil: () => {} };
const req = (url: string, init: RequestInit = {}) => new Request(url, init);

// ---------------------------------------------------------------------------
// http.ts

describe("http helpers", () => {
  it("json sets a content-type once and keeps custom headers", () => {
    const res = json({ ok: true }, { headers: { "x-a": "1" } });
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("x-a")).toBe("1");
    expect(json({ ok: 1 }, { headers: { "content-type": "text/plain" } }).headers.get("content-type")).toBe("text/plain");
  });

  it("problem is an RFC 9457 document with status + detail", async () => {
    const res = problem(418, "Short and stout", "teapot reasons");
    expect(res.status).toBe(418);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect(await res.json()).toEqual({ title: "Short and stout", status: 418, detail: "teapot reasons" });
    expect((await problem(400, "No detail").json()) satisfies Record<string, unknown>).not.toHaveProperty("detail");
  });

  it("readJson parses bodies and enforces the cap before and after reading", async () => {
    expect(await readJson<{ a: number }>(req("https://x.test/", { method: "POST", body: '{"a":1}' }))).toEqual({ a: 1 });
    const big = "x".repeat(100);
    await expect(readJson(req("https://x.test/", { method: "POST", body: big, headers: { "content-length": "999999" } }), 64)).rejects.toThrow(HttpError);
    await expect(readJson(req("https://x.test/", { method: "POST", body: big }), 64)).rejects.toThrow(HttpError);
    await expect(readJson(req("https://x.test/", { method: "POST", body: "not json" }))).rejects.toThrow(HttpError);
  });

  it("toResponse maps HttpError to its problem document and anything else to 500", async () => {
    expect((await toResponse(new HttpError(404, "gone"))).status).toBe(404);
    expect((await toResponse(new Error("boom"))).status).toBe(500);
  });
});

// ---------------------------------------------------------------------------
// router.ts

describe("Router", () => {
  const make = () =>
    new Router<{ token?: string }>()
      .get("/", () => json({ root: true }))
      .get("/users/:id", (_q, _e, _c, p) => json({ id: p.id }))
      .get("/files/*", (_q, _e, _c, p) => json({ rest: p["*"] }))
      .post("/echo", async (q) => json({ body: await q.text() }))
      .all("/any", () => json({ any: true }));

  it("matches params, wildcards and decodes segments", async () => {
    const r = make();
    expect(await (await r.handle(req("https://x.test/users/42"), {}, CTX)).json()).toEqual({ id: "42" });
    expect(await (await r.handle(req("https://x.test/files/a/b.txt"), {}, CTX)).json()).toEqual({ rest: "a/b.txt" });
    expect(await (await r.handle(req("https://x.test/users/a%20b"), {}, CTX)).json()).toEqual({ id: "a b" });
    expect(await (await r.handle(req("https://x.test/"), {}, CTX)).json()).toEqual({ root: true });
    expect(await (await r.handle(req("https://x.test/any"), {}, CTX)).json()).toEqual({ any: true });
  });

  it("404 on unknown paths, 405 when only the method differs, HEAD falls back to GET", async () => {
    const r = make();
    expect((await r.handle(req("https://x.test/nope"), {}, CTX)).status).toBe(404);
    expect((await r.handle(req("https://x.test/echo", { method: "POST" }), {}, CTX)).status).toBe(200);
    expect((await r.handle(req("https://x.test/echo"), {}, CTX)).status).toBe(405);
    expect((await r.handle(req("https://x.test/echo", { method: "HEAD" }), {}, CTX)).status).toBe(405); // echo is POST
    expect((await r.handle(req("https://x.test/users/1", { method: "HEAD" }), {}, CTX)).status).toBe(200);
  });

  it("turns thrown HttpErrors into problem documents", async () => {
    const r = new Router<{}>().get("/boom", () => { throw new HttpError(410, "gone away"); });
    const res = await r.handle(req("https://x.test/boom"), {}, CTX);
    expect(res.status).toBe(410);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
  });
});

// ---------------------------------------------------------------------------
// crypto.ts

describe("crypto helpers", () => {
  it("base64url round-trips bytes and text", () => {
    expect([...b64urlBytes("aGk=")]).toEqual([104, 105]); // "hi"
    const enc = btoa("hello world").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    expect(b64urlText(enc)).toBe("hello world");
  });

  it("hex encodes and sha256Hex matches a known vector", async () => {
    expect(hex(new Uint8Array([0xde, 0xad]))).toBe("dead");
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("hmacSha256 signs with a string or raw key", async () => {
    const mac = await hmacSha256("key", "msg");
    const mac2 = await hmacSha256(new TextEncoder().encode("key"), "msg");
    expect(hex(mac)).toBe(hex(mac2));
  });

  it("safeEqual compares in constant time and rejects length differences", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("", "")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// cidr.ts

describe("CIDR math", () => {
  it("parses IPv4, IPv6 and IPv4-mapped IPv6", () => {
    expect(parseIp("1.2.3.4")).toEqual({ v: 4, n: (1n << 24n) | (2n << 16n) | (3n << 8n) | 4n });
    expect(parseIp("::1")).toEqual({ v: 6, n: 1n });
    expect(parseIp("[::1]")).toEqual({ v: 6, n: 1n });
    expect(parseIp("::ffff:1.2.3.4")).toEqual({ v: 6, n: (0xffffn << 32n) | 0x1020304n });
    expect(parseIp("2001:db8::1")).toEqual({ v: 6, n: parseIp("2001:0db8:0000:0000:0000:0000:0000:0001")!.n });
    expect(parseIp("999.1.1.1")).toBeNull();
    expect(parseIp("1.2.3")).toBeNull();
    expect(parseIp("1.2.3.4.5")).toBeNull();
    expect(parseIp("::gg")).toBeNull();
    expect(parseIp("1:2::3:4::5")).toBeNull();
  });

  it("checks v4 membership including prefix boundaries", () => {
    expect(inCidr("10.1.2.3", "10.0.0.0/8")).toBe(true);
    expect(inCidr("11.0.0.1", "10.0.0.0/8")).toBe(false);
    expect(inCidr("172.16.255.255", "172.16.0.0/12")).toBe(true);
    expect(inCidr("172.32.0.0", "172.16.0.0/12")).toBe(false);
    expect(inCidr("1.2.3.4", "1.2.3.4")).toBe(true); // bare ip = /32
    expect(inCidr("10.0.0.1", "10.0.0.0/33")).toBe(false);
  });

  it("checks v6 membership", () => {
    expect(inCidr("::1", "::1/128")).toBe(true);
    expect(inCidr("::2", "::1/128")).toBe(false);
    expect(inCidr("fc00::ab", "fc00::/7")).toBe(true);
    expect(inCidr("fe80::1", "fc00::/7")).toBe(false);
    expect(inCidr("1.2.3.4", "::/0")).toBe(false); // family mismatch
  });

  it("inAnyCidr and the private list cover the dangerous ranges", () => {
    expect(inAnyCidr("127.0.0.1", PRIVATE_CIDRS)).toBe(true);
    expect(inAnyCidr("100.64.10.10", PRIVATE_CIDRS)).toBe(true); // CGNAT
    expect(inAnyCidr("8.8.8.8", PRIVATE_CIDRS)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// firewall.ts

const F = (over: Partial<RequestFacts> = {}): RequestFacts => ({
  ip: "8.8.8.8", country: "TR", asn: 9121, colo: "ist", method: "GET",
  host: "bot.example", path: "/tg/webhook", userAgent: "Mozilla", tlsVersion: "TLSv1.3",
  httpProtocol: "HTTP/2", botScore: 30, ...over,
});

describe("firewall", () => {
  it("evaluates rules top to bottom; first terminal rule wins; log rules never stop the walk", () => {
    const rules = [
      { id: "observe", description: "", action: "log" as const, when: when.userAgent(/crawler/) },
      { id: "office", description: "", action: "allow" as const, when: when.ipIn(["10.0.0.0/8"]) },
      { id: "blocked-country", description: "", action: "block" as const, when: when.country(["XX"]) },
    ];
    expect(evaluate(rules, F({ ip: "10.1.1.1", userAgent: "crawler/1" }))).toMatchObject({ action: "allow", rule: "office", logged: ["observe"] });
    expect(evaluate(rules, F({ ip: "8.8.8.8", userAgent: "crawler/1", country: "US" }))).toMatchObject({ action: "block", rule: "implicit-deny", logged: ["observe"] });
    expect(evaluate(rules, F({ country: "XX" }))).toMatchObject({ action: "block", rule: "blocked-country" });
  });

  it("combinators: not/all/any/method/path/botScoreBelow", () => {
    const m = when.all(when.method("POST"), when.any(when.path("/admin"), when.botScoreBelow(10)), when.not(when.country(["TR"])));
    expect(m(F({ method: "POST", path: "/admin/x", country: "DE", botScore: 5 }))).toBe(true);
    expect(m(F({ method: "GET", path: "/admin/x", country: "DE", botScore: 5 }))).toBe(false);
    expect(m(F({ method: "POST", path: "/chat", country: "DE", botScore: 5 }))).toBe(true); // any(): score alone satisfies
    expect(m(F({ method: "POST", path: "/chat", country: "DE", botScore: 30 }))).toBe(false);
    expect(m(F({ method: "POST", path: "/chat", country: "DE", botScore: null }))).toBe(false); // no score = not below
    expect(m(F({ method: "POST", path: "/admin", country: "TR", botScore: 5 }))).toBe(false);
  });

  it("path matcher treats a prefix without a trailing slash as a directory", () => {
    const m = when.path("/tg");
    expect(m(F({ path: "/tg/webhook" }))).toBe(true);
    expect(m(F({ path: "/tg" }))).toBe(true);
    expect(m(F({ path: "/tgx" }))).toBe(false);
  });

  it("facts reads cf properties with defaults when absent", () => {
    const f = facts(req("https://bot.example/tg/webhook", { headers: { "cf-connecting-ip": "9.9.9.9", "user-agent": "ua" } }));
    expect(f).toMatchObject({ ip: "9.9.9.9", country: "XX", asn: 0, colo: "local", path: "/tg/webhook", botScore: null });
    const rich = facts(Object.assign(req("https://bot.example/"), {
      cf: { country: "TR", asn: 1, colo: "ist", tlsVersion: "TLSv1.3", httpProtocol: "HTTP/2", botManagement: { score: 1 } },
    }));
    expect(rich).toMatchObject({ country: "TR", asn: 1, botScore: 1 });
  });

  it("list parses comma-separated env values", () => {
    expect(list(" a , b,,c ")).toEqual(["a", "b", "c"]);
    expect(list(undefined)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// access.ts (RS256 signed in-test, JWKS via injectable fetch)

const b64u = (input: string | Uint8Array): string => {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\_/g, "/").replace(/=+$/, "");
};

async function makeAccessSigner(kid = "k1") {
  const pair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true, ["sign", "verify"],
  );
  const publicJwk = { ...(await crypto.subtle.exportKey("jwk", pair.publicKey)), kid, alg: "RS256", use: "sig" };
  const sign = async (claims: Record<string, unknown>, withKid: string | null = kid) => {
    const h = b64u(JSON.stringify({ alg: "RS256", typ: "JWT", ...(withKid ? { kid: withKid } : {}) }));
    const p = b64u(JSON.stringify(claims));
    const key = await crypto.subtle.importKey("jwk", await crypto.subtle.exportKey("jwk", pair.privateKey), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
    return `${h}.${p}.${b64u(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${h}.${p}`))))}`;
  };
  /** A fetch impl that serves the real public JWK; `calls()` reads the hit counter. */
  const jwksFetch = () => {
    let fetches = 0;
    const f = async () => {
      fetches++;
      return new Response(JSON.stringify({ keys: [publicJwk] }), { status: 200 });
    };
    return Object.assign(f, { calls: () => fetches }) as typeof fetch & { calls: () => number };
  };
  return { sign, jwksFetch };
}

describe("verifyAccess", () => {
  const cfg = { teamDomain: "team.cloudflareaccess.com", aud: "aud-1" };
  const request = (token: string) => req("https://worker.test/", { headers: { "cf-access-jwt-assertion": token } });

  it("verifies signature + iss + aud + exp and returns the identity", async () => {
    resetJwksCache();
    const { sign, jwksFetch } = await makeAccessSigner();
    const token = await sign({ iss: `https://${cfg.teamDomain}`, aud: ["aud-1", "other"], sub: "user-1", email: "a@b.test", country: "TR", exp: 9e9 });
    await expect(verifyAccess(request(token), cfg, jwksFetch())).resolves.toEqual({ sub: "user-1", email: "a@b.test", country: "TR" });
  });

  it("rejects tampered, foreign-issuer, wrong-audience and expired tokens", async () => {
    resetJwksCache();
    const { sign, jwksFetch } = await makeAccessSigner();
    const fetchJwks = jwksFetch();
    const good = { iss: `https://${cfg.teamDomain}`, aud: "aud-1", sub: "u", exp: Math.floor(Date.now() / 1000) + 600 };
    await expect(verifyAccess(request(await sign(good)), cfg, fetchJwks)).resolves.toMatchObject({ sub: "u" });

    const [h, p, s] = (await sign(good)).split(".");
    const forged = `${h}.${b64u(JSON.stringify({ ...good, sub: "admin" }))}.${s}`;
    await expect(verifyAccess(request(forged), cfg, fetchJwks)).rejects.toThrow(/signature|key/);
    await expect(verifyAccess(request(await sign({ ...good, iss: "https://evil.test" })), cfg, fetchJwks)).rejects.toThrow("Wrong issuer");
    await expect(verifyAccess(request(await sign({ ...good, aud: "aud-2" })), cfg, fetchJwks)).rejects.toThrow("Wrong audience");
    await expect(verifyAccess(request(await sign({ ...good, exp: Math.floor(Date.now() / 1000) - 10 })), cfg, fetchJwks)).rejects.toThrow("expired");
    await expect(verifyAccess(request(await sign({ ...good, nbf: Math.floor(Date.now() / 1000) + 3600 })), cfg, fetchJwks)).rejects.toThrow("not yet valid");
    await expect(verifyAccess(request(await sign(good, "unknown-kid")), cfg, fetchJwks)).rejects.toThrow("Unknown signing key");
  });

  it("401 without a token, 500 unconfigured, 503 on a failed JWKS fetch, 401 on non-RS256", async () => {
    resetJwksCache();
    const { sign } = await makeAccessSigner();
    await expect(verifyAccess(req("https://w.test/"), cfg)).rejects.toThrow("Identity required");
    await expect(verifyAccess(request(await sign({ exp: 9e9 })), { teamDomain: "", aud: "" })).rejects.toThrow("not configured");
    const failing = (async () => new Response("no", { status: 500 })) as typeof fetch;
    await expect(verifyAccess(request(await sign({ exp: 9e9 })), cfg, failing)).rejects.toThrow("unavailable");
    const fake = `${b64u(JSON.stringify({ alg: "none" }))}.${b64u("{}")}.x`;
    await expect(verifyAccess(request(fake), cfg)).rejects.toThrow("algorithm");
  });

  it("caches the JWKS per team so one sign-in burst fetches certs once", async () => {
    resetJwksCache();
    const { sign, jwksFetch } = await makeAccessSigner();
    const counting = jwksFetch();
    const token = await sign({ iss: `https://${cfg.teamDomain}`, aud: "aud-1", exp: 9e9 });
    await verifyAccess(request(token), cfg, counting);
    await verifyAccess(request(token), cfg, counting);
    expect(counting.calls()).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// trust.ts

describe("trust", () => {
  it("identityOf reads the header with a length cap", () => {
    expect(identityOf(req("https://x.test/", { headers: { [IDENTITY_HEADER]: "user@example.com" } }))).toBe("user@example.com");
    expect(identityOf(req("https://x.test/", { headers: { [IDENTITY_HEADER]: "x".repeat(321) } }))).toBeNull();
    expect(identityOf(req("https://x.test/"))).toBeNull();
  });

  it("allowedByLimiter: no binding means allow", async () => {
    expect(await allowedByLimiter(undefined, "k")).toBe(true);
    expect(await allowedByLimiter({ limit: async () => ({ success: true }) }, "k")).toBe(true);
    expect(await allowedByLimiter({ limit: async () => ({ success: false }) }, "k")).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// url.ts

describe("normalizeUrl", () => {
  it("canonicalizes: strips fragment + tracking params, sorts the rest", () => {
    expect(normalizeUrl("HTTPS://Example.com:443/a?b=2&utm_source=x&a=1#frag")).toBe("https://example.com/a?a=1&b=2");
    expect(normalizeUrl("https://x.test/p?fbclid=1&keep=1")).toBe("https://x.test/p?keep=1");
    expect(normalizeUrl("/rel/path", "https://base.test/dir/")).toBe("https://base.test/rel/path");
  });

  it("rejects non-http schemes and credentials", () => {
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("ftp://x.test/a")).toBeNull();
    expect(normalizeUrl("https://user:pass@x.test/")).toBeNull();
    expect(normalizeUrl("not a url")).toBeNull();
  });
});

describe("isPublicTarget", () => {
  it("allows real public hosts", () => {
    expect(isPublicTarget("https://api.telegram.org/bot123/getMe")).toBe(true);
    expect(isPublicTarget("https://8.8.8.8/x")).toBe(true);
  });

  it("blocks localhost-style names, private ranges and bare hostnames", () => {
    expect(isPublicTarget("http://localhost/x")).toBe(false);
    expect(isPublicTarget("http://api.internal/x")).toBe(false);
    expect(isPublicTarget("http://10.0.0.1/x")).toBe(false);
    expect(isPublicTarget("http://127.0.0.1/x")).toBe(false);
    expect(isPublicTarget("http://[::1]/x")).toBe(false);
    expect(isPublicTarget("http://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isPublicTarget("http://intranet/x")).toBe(false); // no dot, not resolvable as public
    expect(isPublicTarget("::::")).toBe(false);
  });
});
