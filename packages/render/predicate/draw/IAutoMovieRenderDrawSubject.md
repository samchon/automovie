# src/draw/IAutoMovieRenderDrawSubject.ts#IAutoMovieRenderDrawSubject.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/IAutoMovieRenderDrawSubject.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`draw/IAutoMovieRenderDrawSubject.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `ASSEMBLY_BINDINGS` (`src/internal/collision-inspection/ASSEMBLY_BINDINGS.ts:6`), `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`), `DRAW_BINDING_HOOKS` (`src/internal/skeletal-pose/DRAW_BINDING_HOOKS.ts:7`) and 7 more. The handle comes from `AutoMovieRenderFilm.subject`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `listCrowdBoneBatches.ts`, `listUndrawnBodies.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false
