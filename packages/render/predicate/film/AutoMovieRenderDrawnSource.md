# src/film/AutoMovieRenderDrawnSource.ts#AutoMovieRenderDrawnSource.shotEffects

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/AutoMovieRenderDrawnSource.ts` and the 75 internal modules reachable from `mountShotEffectSource` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Filament, three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/drawn-sources/mountShotEffectSource.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "draws each declared shot's effects and water at its shot second, bit-exactly again at that second" (`internal/production-scheduling/selectFilmSubject.test.ts:412`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false

# src/film/AutoMovieRenderDrawnSource.ts#AutoMovieRenderDrawnSource.softProps

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/AutoMovieRenderDrawnSource.ts` and the 90 internal modules reachable from `mountSoftPropSource` for subject words. Words found: eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: DirectXTex, Humanoit, three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/drawn-sources/mountSoftPropSource.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`), `SHADOW_MASKS` (`src/internal/environment-lighting/SHADOW_MASKS.ts:6`) and 2 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "draws the level of a surface at each placed frame beside the film's soft props" (`internal/production-scheduling/selectFilmSubject.test.ts:171`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false

# src/film/AutoMovieRenderDrawnSource.ts#AutoMovieRenderDrawnSource.surfaces

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/film/AutoMovieRenderDrawnSource.ts` and the 99 internal modules reachable from `mountSurfaceSource` for subject words. Words found: eye. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: DirectXTex, Humanoit, three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/drawn-sources/mountSurfaceSource.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`), `SHADOW_MASKS` (`src/internal/environment-lighting/SHADOW_MASKS.ts:6`) and 2 more. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "draws the level of a surface at each placed frame beside the film's soft props" (`internal/production-scheduling/selectFilmSubject.test.ts:171`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false
