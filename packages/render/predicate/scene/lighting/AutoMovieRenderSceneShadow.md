# src/scene/lighting/AutoMovieRenderSceneShadow.ts#AutoMovieRenderSceneShadow.applyParticipation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderSceneShadow.ts` and the 15 internal modules reachable from `applyShadowParticipation` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/environment-lighting/applyShadowParticipation.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `SHADOW_MASKS` (`src/internal/environment-lighting/SHADOW_MASKS.ts:6`), `SHADOW_MASK_BINDINGS` (`src/internal/environment-lighting/SHADOW_MASK_BINDINGS.ts:4`), `SHADOW_ROLES` (`src/internal/environment-lighting/SHADOW_ROLES.ts:9`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `applyShadowParticipation` is tested directly (`internal/environment-lighting/applyShadowParticipation.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderSceneShadow.applyParticipation` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/lighting/AutoMovieRenderSceneShadow.ts#AutoMovieRenderSceneShadow.assertProfile

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderSceneShadow.ts` and the 47 internal modules reachable from `nameUndrawnShadows` for subject words. Words found: eye, foot. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/environment-lighting/nameUndrawnShadows.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `PANEL_CASTERS` (`src/internal/environment-lighting/PANEL_CASTERS.ts:4`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "draws a point light under the scene's VSM without its shadow, and names it" (`internal/film-compositing/renderScenePass.test.ts:217`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false

# src/scene/lighting/AutoMovieRenderSceneShadow.ts#AutoMovieRenderSceneShadow.invalidatePrograms

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderSceneShadow.ts` and the 5 internal modules reachable from `invalidateShadowPrograms` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/environment-lighting/invalidateShadowPrograms.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Shared materials are marked only once."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "notifies material updates when the effective shadow policy changes and when it is restored" (`internal/film-compositing/renderScenePass.test.ts:94`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false

# src/scene/lighting/AutoMovieRenderSceneShadow.ts#AutoMovieRenderSceneShadow.prepareFilter

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderSceneShadow.ts` and the 5 internal modules reachable from `rendererShadowType` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/environment-lighting/rendererShadowType.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "type` of its own renderer: `applyRendererEnvironment` sets it for a built scene."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderSceneShadow.prepareFilter` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/lighting/AutoMovieRenderSceneShadow.ts#AutoMovieRenderSceneShadow.resetTargets

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderSceneShadow.ts` and the 47 internal modules reachable from `resetSceneShadowTargets` for subject words. Words found: eye, foot. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/environment-lighting/resetSceneShadowTargets.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `PANEL_CASTERS` (`src/internal/environment-lighting/PANEL_CASTERS.ts:4`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "retires every retained per-light shadow target, hidden lights included, on a filter change" (`internal/film-compositing/renderScenePass.test.ts:330`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false
