[**@tgstack/edge**](../README.md)

***

[@tgstack/edge](../README.md) / Action

# Type Alias: Action

> **Action** = `"allow"` \| `"block"` \| `"access"` \| `"log"`

Defined in: [src/firewall.ts:8](https://github.com/keyvanarasteh/edge/blob/master/src/firewall.ts#L8)

The wall as code. Rules are read top to bottom; the first terminal rule wins.
`log` rules never stop the walk. When nothing matches the verdict is `block`: the list must end with its own default.
Ported verbatim from workers-lab `edge/firewall.ts`.
