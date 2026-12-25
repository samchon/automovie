# src/scene/skeletal/AutoMovieRenderSkinReadback.ts#AutoMovieRenderSkinReadback.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/skeletal/AutoMovieRenderSkinReadback.ts` and the 42 internal modules reachable from `prepareSkinReadback` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/skeletal-pose/prepareSkinReadback.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `prepareSkinReadback` is tested directly (`internal/skeletal-pose/prepareSkinReadback.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSkinReadback.prepare` through the public export on two unrelated inputs.

- satisfied: false
