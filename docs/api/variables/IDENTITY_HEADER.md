[**@tgstack/edge**](../README.md)

***

[@tgstack/edge](../README.md) / IDENTITY\_HEADER

# Variable: IDENTITY\_HEADER

> `const` **IDENTITY\_HEADER**: `"x-tgstack-identity"` = `'x-tgstack-identity'`

Defined in: [src/trust.ts:7](https://github.com/keyvanarasteh/edge/blob/master/src/trust.ts#L7)

How a gateway hands identity to the workers behind it. Those workers have no public route
(`workers_dev: false`, no `routes`), so a request can only reach them through the gateway's service
binding, and the gateway always removes these headers from the client before it sets its own.
Ported from workers-lab `edge/trust.ts`; the header name is brand-neutral here.
