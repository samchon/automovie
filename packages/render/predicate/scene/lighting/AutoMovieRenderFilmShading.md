# src/scene/lighting/AutoMovieRenderFilmShading.ts#AutoMovieRenderFilmShading.bakeProbes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmShading.ts` and the 34 internal modules reachable from `bakeFilmLightProbes` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Bevy, OpenUSD. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/film-compositing/bakeFilmLightProbes.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "The renderer's target, clear colour and alpha, clear policy, tone curve and exposure, and the scene's background and override material are restored before it returns or throws."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `bakeFilmLightProbes` is tested directly (`internal/film-compositing/bakeFilmLightProbes.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderFilmShading.bakeProbes` through the public export on two unrelated inputs.

- satisfied: false
