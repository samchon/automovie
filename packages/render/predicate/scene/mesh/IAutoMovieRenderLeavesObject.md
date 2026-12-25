# src/scene/mesh/IAutoMovieRenderLeavesObject.ts#IAutoMovieRenderLeavesObject.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A draw path for leaves alone (`src/internal/wind-bend/prepareWindBend.ts`, `AutoMoviePhysicsWind.leaves`), while the render rules say a leaf needs no path of its own. Repair: express the turning as a declared per-part motion that the one deformation path applies.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (0 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/scene/mesh/IAutoMovieRenderLeavesObject.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). The handle comes from `AutoMovieRenderLeaves.prepare`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `createPlacedDeformation.ts`, `createWindBendDeformation.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false

# src/scene/mesh/IAutoMovieRenderLeavesObject.ts#IAutoMovieRenderLeavesObject.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A draw path for leaves alone (`src/internal/wind-bend/prepareWindBend.ts`, `AutoMoviePhysicsWind.leaves`), while the render rules say a leaf needs no path of its own. Repair: express the turning as a declared per-part motion that the one deformation path applies.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). The handle comes from `AutoMovieRenderLeaves.prepare`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Tests at commit 0c3c9c9833 exercise it through the public name (CI job 160235514070), but commit 4b6030e49c then changed `createPlacedDeformation.ts`, `createWindBendDeformation.ts` on this call path and no CI run has verified that. Repair: cite a CI run of a commit that holds the change.

- satisfied: false
