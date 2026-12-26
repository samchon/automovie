# src/scene/lighting/AutoMovieRenderFilmDisplay.ts#AutoMovieRenderFilmDisplay.prototype.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmDisplay.ts` and the 3 internal modules reachable from `disposeBeautyDisplay`, `disposeDisplayReduction` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Release the frame, the copy, the programs and the quads."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `disposeBeautyDisplay` is tested directly (`internal/film-compositing/drawBeautyDisplay.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderFilmDisplay.prototype.dispose` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/lighting/AutoMovieRenderFilmDisplay.ts#AutoMovieRenderFilmDisplay.prototype.draw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmDisplay.ts` and the 4 internal modules reachable from `drawBeautyDisplay` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/film-compositing/drawBeautyDisplay.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Run `draw` on a multisampled frame, then copy its picture and depth over the renderer's current target, which is restored before it returns or throws."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `drawBeautyDisplay` is tested directly (`internal/film-compositing/drawBeautyDisplay.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderFilmDisplay.prototype.draw` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/lighting/AutoMovieRenderFilmDisplay.ts#AutoMovieRenderFilmDisplay.prototype.reduce

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmDisplay.ts` and the 6 internal modules reachable from `reduceDisplay` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (6 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/film-compositing/reduceDisplay.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `reduceDisplay` is tested directly (`internal/film-compositing/reduceDisplay.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderFilmDisplay.prototype.reduce` through the public export on two unrelated inputs.

- satisfied: false
