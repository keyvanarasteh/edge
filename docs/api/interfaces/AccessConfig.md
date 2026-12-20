[**@tgstack/edge**](../README.md)

***

[@tgstack/edge](../README.md) / AccessConfig

# Interface: AccessConfig

Defined in: [src/access.ts:10](https://github.com/keyvanarasteh/edge/blob/master/src/access.ts#L10)

Cloudflare Access (Zero Trust): Access signs a JWT for every request it lets through and sends it in
`Cf-Access-Jwt-Assertion`. We check signature, issuer, audience and time ourselves, so a request that
reached the worker some other way does not get an identity. Ported from workers-lab `edge/access.ts`
(≡ FW-Invisibles); an injectable `fetchImpl` makes the JWKS fetch testable offline.

## Properties

### aud

> **aud**: `string`

Defined in: [src/access.ts:14](https://github.com/keyvanarasteh/edge/blob/master/src/access.ts#L14)

the application's AUD tag from the Zero Trust dashboard

***

### teamDomain

> **teamDomain**: `string`

Defined in: [src/access.ts:12](https://github.com/keyvanarasteh/edge/blob/master/src/access.ts#L12)

e.g. `myteam.cloudflareaccess.com`
