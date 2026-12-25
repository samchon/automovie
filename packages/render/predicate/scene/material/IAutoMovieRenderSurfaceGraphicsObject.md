# src/scene/material/IAutoMovieRenderSurfaceGraphicsObject.ts#IAutoMovieRenderSurfaceGraphicsObject.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/IAutoMovieRenderSurfaceGraphicsObject.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`scene/material/IAutoMovieRenderSurfaceGraphicsObject.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `CARTOON_STAGES` (`src/internal/cartoon-drawing/CARTOON_STAGES.ts:6`), `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`) and 9 more. The handle comes from `AutoMovieRenderSurfaceGraphic.prepare`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `prepare.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderSurfaceGraphicsObject`, on two unrelated scenes.

- satisfied: false

# src/scene/material/IAutoMovieRenderSurfaceGraphicsObject.ts#IAutoMovieRenderSurfaceGraphicsObject.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/IAutoMovieRenderSurfaceGraphicsObject.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `CARTOON_STAGES` (`src/internal/cartoon-drawing/CARTOON_STAGES.ts:6`), `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`) and 9 more. The handle comes from `AutoMovieRenderSurfaceGraphic.prepare`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `prepare.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderSurfaceGraphicsObject`, on two unrelated scenes.

- satisfied: false

# src/scene/material/IAutoMovieRenderSurfaceGraphicsObject.ts#IAutoMovieRenderSurfaceGraphicsObject.renderFeeds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/IAutoMovieRenderSurfaceGraphicsObject.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`scene/material/IAutoMovieRenderSurfaceGraphicsObject.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `CARTOON_STAGES` (`src/internal/cartoon-drawing/CARTOON_STAGES.ts:6`), `DIRECTIONAL_ANCHORS` (`src/internal/environment-lighting/DIRECTIONAL_ANCHORS.ts:6`), `DRAW_BINDINGS` (`src/internal/skeletal-pose/DRAW_BINDINGS.ts:9`) and 9 more. The handle comes from `AutoMovieRenderSurfaceGraphic.prepare`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. Tests that mention a member of this name: `prepare.test.ts`; they reach it in at most one block through a public export, or only through internal functions. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderSurfaceGraphicsObject`, on two unrelated scenes.

- satisfied: false
