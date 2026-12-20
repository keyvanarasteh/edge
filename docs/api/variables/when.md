[**@tgstack/edge**](../README.md)

***

[@tgstack/edge](../README.md) / when

# Variable: when

> `const` **when**: `object`

Defined in: [src/firewall.ts:70](https://github.com/keyvanarasteh/edge/blob/master/src/firewall.ts#L70)

Matchers, named so a rule reads like the sentence it stands for.

## Type Declaration

### all

> **all**: (...`ms`) => [`Matcher`](../type-aliases/Matcher.md)

#### Parameters

##### ms

...[`Matcher`](../type-aliases/Matcher.md)[]

#### Returns

[`Matcher`](../type-aliases/Matcher.md)

### always

> **always**: () => [`Matcher`](../type-aliases/Matcher.md)

#### Returns

[`Matcher`](../type-aliases/Matcher.md)

### any

> **any**: (...`ms`) => [`Matcher`](../type-aliases/Matcher.md)

#### Parameters

##### ms

...[`Matcher`](../type-aliases/Matcher.md)[]

#### Returns

[`Matcher`](../type-aliases/Matcher.md)

### asn

> **asn**: (`asns`) => [`Matcher`](../type-aliases/Matcher.md)

#### Parameters

##### asns

readonly `number`[]

#### Returns

[`Matcher`](../type-aliases/Matcher.md)

### botScoreBelow

> **botScoreBelow**: (`n`) => [`Matcher`](../type-aliases/Matcher.md)

#### Parameters

##### n

`number`

#### Returns

[`Matcher`](../type-aliases/Matcher.md)

### country

> **country**: (`codes`) => [`Matcher`](../type-aliases/Matcher.md)

#### Parameters

##### codes

readonly `string`[]

#### Returns

[`Matcher`](../type-aliases/Matcher.md)

### ipIn

> **ipIn**: (`cidrs`) => [`Matcher`](../type-aliases/Matcher.md)

#### Parameters

##### cidrs

readonly `string`[]

#### Returns

[`Matcher`](../type-aliases/Matcher.md)

### method

> **method**: (...`methods`) => [`Matcher`](../type-aliases/Matcher.md)

#### Parameters

##### methods

...`string`[]

#### Returns

[`Matcher`](../type-aliases/Matcher.md)

### not

> **not**: (`m`) => [`Matcher`](../type-aliases/Matcher.md)

#### Parameters

##### m

[`Matcher`](../type-aliases/Matcher.md)

#### Returns

[`Matcher`](../type-aliases/Matcher.md)

### path

> **path**: (...`prefixes`) => [`Matcher`](../type-aliases/Matcher.md)

#### Parameters

##### prefixes

...`string`[]

#### Returns

[`Matcher`](../type-aliases/Matcher.md)

### userAgent

> **userAgent**: (`re`) => [`Matcher`](../type-aliases/Matcher.md)

#### Parameters

##### re

`RegExp`

#### Returns

[`Matcher`](../type-aliases/Matcher.md)
