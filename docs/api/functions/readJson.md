[**@tgstack/edge**](../README.md)

***

[@tgstack/edge](../README.md) / readJson

# Function: readJson()

> **readJson**\<`T`\>(`req`, `maxBytes?`): `Promise`\<`T`\>

Defined in: [src/http.ts:28](https://github.com/keyvanarasteh/edge/blob/master/src/http.ts#L28)

Reads a JSON body with a size cap, so a large body cannot exhaust the isolate.

## Type Parameters

### T

`T`

## Parameters

### req

`Request`

### maxBytes?

`number` = `...`

## Returns

`Promise`\<`T`\>
