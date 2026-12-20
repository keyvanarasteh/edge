[**@tgstack/edge**](../README.md)

***

[@tgstack/edge](../README.md) / Handler

# Type Alias: Handler\<E\>

> **Handler**\<`E`\> = (`req`, `env`, `ctx`, `params`) => `Response` \| `Promise`\<`Response`\>

Defined in: [src/router.ts:10](https://github.com/keyvanarasteh/edge/blob/master/src/router.ts#L10)

A route handler: the request, the worker's bindings, the execution context and the path parameters.

## Type Parameters

### E

`E`

## Parameters

### req

`Request`

### env

`E`

### ctx

[`Executor`](../interfaces/Executor.md)

### params

`Record`\<`string`, `string`\>

## Returns

`Response` \| `Promise`\<`Response`\>
