# src/scene/inspection/IAutoMovieRenderInspectionDiagnosticsProps.ts#IAutoMovieRenderInspectionDiagnosticsProps.render

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/IAutoMovieRenderInspectionDiagnosticsProps.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A member of an interface at a host or handle boundary (`scene/inspection/IAutoMovieRenderInspectionDiagnosticsProps.ts`). It states a call, not a calculation: no method, constant or limit belongs to it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Render the scene once, through the caller's camera and target."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. No test reaches it. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderInspectionDiagnosticsProps`, on two unrelated scenes.

- satisfied: false
