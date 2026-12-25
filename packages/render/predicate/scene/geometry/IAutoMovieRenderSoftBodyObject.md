# src/scene/geometry/IAutoMovieRenderSoftBodyObject.ts#IAutoMovieRenderSoftBodyObject.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/geometry/IAutoMovieRenderSoftBodyObject.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`), `SHADOW_MASKS` (`src/internal/environment-lighting/SHADOW_MASKS.ts:6`) and 2 more. The handle comes from `AutoMovieRenderSceneLayout.buildSoftProps`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `buildSoftBodyObject.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderSoftBodyObject`, on two unrelated scenes.

- satisfied: false

# src/scene/geometry/IAutoMovieRenderSoftBodyObject.ts#IAutoMovieRenderSoftBodyObject.update

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/geometry/IAutoMovieRenderSoftBodyObject.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (0 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/scene/geometry/IAutoMovieRenderSoftBodyObject.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `READABLE_VERTEX_PATCHES` (`src/internal/material-textures/READABLE_VERTEX_PATCHES.ts:4`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`), `SHADOW_MASKS` (`src/internal/environment-lighting/SHADOW_MASKS.ts:6`) and 2 more. The handle comes from `AutoMovieRenderSceneLayout.buildSoftProps`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `buildSoftBodyObject.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderSoftBodyObject`, on two unrelated scenes.

- satisfied: false
