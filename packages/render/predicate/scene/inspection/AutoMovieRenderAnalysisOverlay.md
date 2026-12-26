# src/scene/inspection/AutoMovieRenderAnalysisOverlay.ts#AutoMovieRenderAnalysisOverlay.build

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/inspection/AutoMovieRenderAnalysisOverlay.ts` and the 5 internal modules reachable from `buildAnalysisOverlay` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (5 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/diagnostic-overlays/buildAnalysisOverlay.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `buildAnalysisOverlay` is tested directly (`internal/diagnostic-overlays/buildAnalysisOverlay.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderAnalysisOverlay.build` through the public export on two unrelated inputs.

- satisfied: false
