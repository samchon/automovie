# src/film/AutoMovieRenderFilm.ts#AutoMovieRenderFilm.empty

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/AutoMovieRenderFilm.ts` and the 22 internal modules reachable from `createEmptyFilm` for subject words. Words found: eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/production-scheduling/createEmptyFilm.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `createEmptyFilm` is tested directly (`internal/production-scheduling/createEmptyFilm.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderFilm.empty` through the public export on two unrelated inputs.

- satisfied: false

# src/film/AutoMovieRenderFilm.ts#AutoMovieRenderFilm.subject

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/AutoMovieRenderFilm.ts` and the 626 internal modules reachable from `selectFilmSubject` for subject words. Words found: actor, character, eye, leaf, leaves, tree, viseme, walk. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. Speaker, viseme and lip words belong to the film's `voices` reader and the lip-sync finding, which this unit hands on without computing a mouth; they are judged on `IAutoMovieRenderDrawScene.voices` and `measureDialogueLipSync`. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/production-scheduling/selectFilmSubject.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `ASSEMBLY_BINDINGS` (`src/internal/collision-inspection/ASSEMBLY_BINDINGS.ts:6`), `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`), `DRAW_BINDING_HOOKS` (`src/internal/skeletal-pose/DRAW_BINDING_HOOKS.ts:7`) and 7 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `listCrowdBoneBatches.ts`, `listUndrawnBodies.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false

# src/film/AutoMovieRenderFilm.ts#AutoMovieRenderFilm.subjects

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/AutoMovieRenderFilm.ts` and the 627 internal modules reachable from `selectFilmSubjects` for subject words. Words found: actor, character, eye, leaf, leaves, tree, viseme, walk. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. Speaker, viseme and lip words belong to the film's `voices` reader and the lip-sync finding, which this unit hands on without computing a mouth; they are judged on `IAutoMovieRenderDrawScene.voices` and `measureDialogueLipSync`. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/production-scheduling/selectFilmSubjects.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `ASSEMBLY_BINDINGS` (`src/internal/collision-inspection/ASSEMBLY_BINDINGS.ts:6`), `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`), `DRAW_BINDING_HOOKS` (`src/internal/skeletal-pose/DRAW_BINDING_HOOKS.ts:7`) and 7 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderFilm.subjects` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false
