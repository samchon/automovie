# src/draw/AutoMovieRenderDrawPlacement.ts#AutoMovieRenderDrawPlacement.prototype.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDrawPlacement.ts` and the 352 internal modules reachable from `frameDrawPlacement` for subject words. Words found: character, eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: OpenUSD, three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/draw-session/frameDrawPlacement.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`) and 1 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderDrawPlacement.prototype.frame` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/draw/AutoMovieRenderDrawPlacement.ts#AutoMovieRenderDrawPlacement.prototype.inspect

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDrawPlacement.ts` and the 349 internal modules reachable from `inspectDrawPlacement` for subject words. Words found: character, eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/inspectDrawPlacement.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`) and 1 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `listCrowdBoneBatches.ts`, `listUndrawnBodies.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false

# src/draw/AutoMovieRenderDrawPlacement.ts#AutoMovieRenderDrawPlacement.prototype.restore

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDrawPlacement.ts` and the 1 internal modules reachable from `restoreDrawPlacement` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 6 test blocks, among them "reads the film's own marks only when a placed request needs them, as last placed" (`film/AutoMovieRenderFilm.test.ts:183`); "reuses the stock inspection across draws of one subject" (`internal/draw-session/createDrawInspection.test.ts:44`); "places each layer on its own entry's clock before delegating" (`internal/draw-session/placeDrawLayer.test.ts:42`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/draw/AutoMovieRenderDrawPlacement.ts#AutoMovieRenderDrawPlacement.replaceInspection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/draw/AutoMovieRenderDrawPlacement.ts` and the 303 internal modules reachable from `replaceDrawInspection` for subject words. Words found: character, eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/draw-session/replaceDrawInspection.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`) and 1 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `listCrowdBoneBatches.ts`, `listUndrawnBodies.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false
