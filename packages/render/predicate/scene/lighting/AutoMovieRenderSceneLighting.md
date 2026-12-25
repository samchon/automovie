# src/scene/lighting/AutoMovieRenderSceneLighting.ts#AutoMovieRenderSceneLighting.applyLightState

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderSceneLighting.ts` and the 47 internal modules reachable from `applySceneLightState` for subject words. Words found: eye, foot. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/environment-lighting/applySceneLightState.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `PANEL_CASTERS` (`src/internal/environment-lighting/PANEL_CASTERS.ts:4`), `SHADOW_MAP_REQUESTS` (`src/internal/environment-lighting/SHADOW_MAP_REQUESTS.ts:4`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `applySceneLightState` is tested directly (`internal/environment-lighting/applySceneLightState.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSceneLighting.applyLightState` through the public export on two unrelated inputs.

- satisfied: false
