# src/scene/mesh/AutoMovieRenderStrands.ts#AutoMovieRenderStrands.bind

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/AutoMovieRenderStrands.ts` and the 2 internal modules reachable from `bindStrands` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (2 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/strand-coverage/bindStrands.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `MESH_STRANDS` (`src/internal/strand-coverage/MESH_STRANDS.ts:6`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `bindStrands` is tested directly (`internal/strand-coverage/drawWithStrands.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderStrands.bind` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/mesh/AutoMovieRenderStrands.ts#AutoMovieRenderStrands.draw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/AutoMovieRenderStrands.ts` and the 20 internal modules reachable from `drawWithStrands` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Embree, TressFX, three.js. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/strand-coverage/drawWithStrands.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `MESH_STRANDS` (`src/internal/strand-coverage/MESH_STRANDS.ts:6`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `drawWithStrands` is tested directly (`internal/strand-coverage/drawWithStrands.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderStrands.draw` through the public export on two unrelated inputs.

- satisfied: false
