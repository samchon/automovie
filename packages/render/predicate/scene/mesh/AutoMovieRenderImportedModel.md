# src/scene/mesh/AutoMovieRenderImportedModel.ts#AutoMovieRenderImportedModel.IInspectedBones.nodeOf

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/AutoMovieRenderImportedModel.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`scene/mesh/AutoMovieRenderImportedModel.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderImportedModel.IInspectedBones.nodeOf` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/mesh/AutoMovieRenderImportedModel.ts#AutoMovieRenderImportedModel.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/mesh/AutoMovieRenderImportedModel.ts` and the 4 internal modules reachable from `buildImportedModel` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/skeletal-pose/buildImportedModel.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `buildImportedModel` is tested directly (`internal/skeletal-pose/buildImportedModel.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderImportedModel.create` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/mesh/AutoMovieRenderImportedModel.ts#AutoMovieRenderImportedModel.mapBones

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

It maps bones through `src/internal/skeletal-pose/mapImportedBones.ts`, which resolves humanoid Mixamo and DCC joint names (`AutoMovieIngestJoints.resolver`). Repair: take the node-to-joint map from the importer (exchange) and keep render to the mapping it is given.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (2 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/skeletal-pose/readImportedBones.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `readImportedBones` is tested directly (`internal/skeletal-pose/readImportedBones.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderImportedModel.mapBones` through the public export on two unrelated inputs.

- satisfied: false
