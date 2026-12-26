# src/scene/mesh/IAutoMovieRenderBodyBinding.ts#IAutoMovieRenderBodyBinding.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/IAutoMovieRenderBodyBinding.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (0 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/scene/mesh/IAutoMovieRenderBodyBinding.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. The handle comes from `AutoMovieRenderBody.bind`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `bindStagedBodySkin.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderBodyBinding`, on two unrelated scenes.

- satisfied: false

# src/scene/mesh/IAutoMovieRenderBodyBinding.ts#IAutoMovieRenderBodyBinding.write

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/IAutoMovieRenderBodyBinding.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (0 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/scene/mesh/IAutoMovieRenderBodyBinding.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. The handle comes from `AutoMovieRenderBody.bind`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `bindStagedBodySkin.test.ts`, `AutoMovieRenderHumanPolygonPlayback.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderBodyBinding`, on two unrelated scenes.

- satisfied: false
