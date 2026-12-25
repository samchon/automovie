# src/scene/inspection/IAutoMovieRenderInspectionHandle.ts#IAutoMovieRenderInspectionHandle.bounds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/IAutoMovieRenderInspectionHandle.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (0 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/scene/inspection/IAutoMovieRenderInspectionHandle.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`) and 1 more. The handle comes from `AutoMovieRenderInspection.apply`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `createInspectionDiagnosticOverlay.test.ts`, `createDrawInspection.test.ts`, `replaceDrawInspection.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderInspectionHandle`, on two unrelated scenes.

- satisfied: false

# src/scene/inspection/IAutoMovieRenderInspectionHandle.ts#IAutoMovieRenderInspectionHandle.labels

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/IAutoMovieRenderInspectionHandle.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (0 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/scene/inspection/IAutoMovieRenderInspectionHandle.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`) and 1 more. The handle comes from `AutoMovieRenderInspection.apply`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `applyRenderInspection.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderInspectionHandle`, on two unrelated scenes.

- satisfied: false

# src/scene/inspection/IAutoMovieRenderInspectionHandle.ts#IAutoMovieRenderInspectionHandle.resize

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/IAutoMovieRenderInspectionHandle.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`scene/inspection/IAutoMovieRenderInspectionHandle.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`) and 1 more. The handle comes from `AutoMovieRenderInspection.apply`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `applyRenderInspection.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderInspectionHandle`, on two unrelated scenes.

- satisfied: false

# src/scene/inspection/IAutoMovieRenderInspectionHandle.ts#IAutoMovieRenderInspectionHandle.restore

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/IAutoMovieRenderInspectionHandle.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`) and 1 more. The handle comes from `AutoMovieRenderInspection.apply`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `listCrowdBoneBatches.ts`, `listUndrawnBodies.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false

# src/scene/inspection/IAutoMovieRenderInspectionHandle.ts#IAutoMovieRenderInspectionHandle.update

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/IAutoMovieRenderInspectionHandle.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (0 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/scene/inspection/IAutoMovieRenderInspectionHandle.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `INSTANCE_PICK_SOURCES` (`src/internal/formation-instancing/INSTANCE_PICK_SOURCES.ts:6`), `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`) and 1 more. The handle comes from `AutoMovieRenderInspection.apply`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `listCrowdBoneBatches.ts`, `listUndrawnBodies.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false
