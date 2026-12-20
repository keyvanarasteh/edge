[**@tgstack/edge**](../README.md)

***

[@tgstack/edge](../README.md) / Router

# Class: Router\<E\>

Defined in: [src/router.ts:43](https://github.com/keyvanarasteh/edge/blob/master/src/router.ts#L43)

Small first-match router. 404 when no path matches, 405 when the path matches with another method.

## Type Parameters

### E

`E`

## Constructors

### Constructor

> **new Router**\<`E`\>(): `Router`\<`E`\>

#### Returns

`Router`\<`E`\>

## Methods

### all()

> **all**(`path`, `h`): `Router`\<`E`\>

Defined in: [src/router.ts:53](https://github.com/keyvanarasteh/edge/blob/master/src/router.ts#L53)

#### Parameters

##### path

`string`

##### h

[`Handler`](../type-aliases/Handler.md)\<`E`\>

#### Returns

`Router`\<`E`\>

***

### delete()

> **delete**(`path`, `h`): `Router`\<`E`\>

Defined in: [src/router.ts:52](https://github.com/keyvanarasteh/edge/blob/master/src/router.ts#L52)

#### Parameters

##### path

`string`

##### h

[`Handler`](../type-aliases/Handler.md)\<`E`\>

#### Returns

`Router`\<`E`\>

***

### get()

> **get**(`path`, `h`): `Router`\<`E`\>

Defined in: [src/router.ts:50](https://github.com/keyvanarasteh/edge/blob/master/src/router.ts#L50)

#### Parameters

##### path

`string`

##### h

[`Handler`](../type-aliases/Handler.md)\<`E`\>

#### Returns

`Router`\<`E`\>

***

### handle()

> **handle**(`req`, `env`, `ctx`): `Promise`\<`Response`\>

Defined in: [src/router.ts:55](https://github.com/keyvanarasteh/edge/blob/master/src/router.ts#L55)

#### Parameters

##### req

`Request`

##### env

`E`

##### ctx

[`Executor`](../interfaces/Executor.md)

#### Returns

`Promise`\<`Response`\>

***

### on()

> **on**(`method`, `path`, `handler`): `this`

Defined in: [src/router.ts:46](https://github.com/keyvanarasteh/edge/blob/master/src/router.ts#L46)

#### Parameters

##### method

`string`

##### path

`string`

##### handler

[`Handler`](../type-aliases/Handler.md)\<`E`\>

#### Returns

`this`

***

### post()

> **post**(`path`, `h`): `Router`\<`E`\>

Defined in: [src/router.ts:51](https://github.com/keyvanarasteh/edge/blob/master/src/router.ts#L51)

#### Parameters

##### path

`string`

##### h

[`Handler`](../type-aliases/Handler.md)\<`E`\>

#### Returns

`Router`\<`E`\>
