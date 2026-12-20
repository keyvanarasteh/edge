[**@tgstack/edge**](../README.md)

***

[@tgstack/edge](../README.md) / isPublicTarget

# Function: isPublicTarget()

> **isPublicTarget**(`url`): `boolean`

Defined in: [src/url.ts:26](https://github.com/keyvanarasteh/edge/blob/master/src/url.ts#L26)

SSRF guard: never a loopback, private or internal target. Workers cannot reach private networks
anyway, and they cannot resolve DNS first, so this is defence in depth on the names and literals we see.
Use it before every fetch of a URL a user gave you (security rule 8).

## Parameters

### url

`string`

## Returns

`boolean`
