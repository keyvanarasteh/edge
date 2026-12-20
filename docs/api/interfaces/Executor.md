[**@tgstack/edge**](../README.md)

***

[@tgstack/edge](../README.md) / Executor

# Interface: Executor

Defined in: [src/router.ts:5](https://github.com/keyvanarasteh/edge/blob/master/src/router.ts#L5)

The execution context a handler gets; the Workers runtime's `ExecutionContext`
satisfies it structurally — no Cloudflare import needed.

## Methods

### waitUntil()

> **waitUntil**(`promise`): `void`

Defined in: [src/router.ts:6](https://github.com/keyvanarasteh/edge/blob/master/src/router.ts#L6)

#### Parameters

##### promise

`Promise`\<`unknown`\>

#### Returns

`void`
