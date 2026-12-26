# src/scene/skeletal/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.IFace.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/scene/skeletal/AutoMovieRenderHumanCartoon.ts` draws a face with brows, lids, lips, jaw, gaze and blinks from facial action units (`src/internal/polygon-body/`). Repair: delete it from render; declare the face as ordinary geometry and morph channels in its owning package.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Release every created geometry and material."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderHumanCartoon.IFace.dispose` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/skeletal/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.IFaceDriverProps.gazeAt

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/scene/skeletal/AutoMovieRenderHumanCartoon.ts` draws a face with brows, lids, lips, jaw, gaze and blinks from facial action units (`src/internal/polygon-body/`). Repair: delete it from render; declare the face as ordinary geometry and morph channels in its owning package.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`scene/skeletal/AutoMovieRenderHumanCartoon.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderHumanCartoon.IFaceDriverProps.gazeAt` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/skeletal/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.IHeadBounds.frontAt

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/scene/skeletal/AutoMovieRenderHumanCartoon.ts` draws a face with brows, lids, lips, jaw, gaze and blinks from facial action units (`src/internal/polygon-body/`). Repair: delete it from render; declare the face as ordinary geometry and morph channels in its owning package.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`scene/skeletal/AutoMovieRenderHumanCartoon.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderHumanCartoon.IHeadBounds.frontAt` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/skeletal/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.buildFace

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/scene/skeletal/AutoMovieRenderHumanCartoon.ts` draws a face with brows, lids, lips, jaw, gaze and blinks from facial action units (`src/internal/polygon-body/`). Repair: delete it from render; declare the face as ordinary geometry and morph channels in its owning package.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (15 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/polygon-body/buildHumanCartoonFace.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "Build an owned cartoon face for a polygon head attachment."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `buildHumanCartoonFace` is tested directly (`internal/polygon-body/buildHumanCartoonFace.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderHumanCartoon.buildFace` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/skeletal/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.fromChannels

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/scene/skeletal/AutoMovieRenderHumanCartoon.ts` draws a face with brows, lids, lips, jaw, gaze and blinks from facial action units (`src/internal/polygon-body/`). Repair: delete it from render; declare the face as ordinary geometry and morph channels in its owning package.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (3 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/polygon-body/readCartoonChannels.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `readCartoonChannels` is tested directly (`internal/polygon-body/readCartoonChannels.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderHumanCartoon.fromChannels` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/skeletal/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.prepareDriver

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/scene/skeletal/AutoMovieRenderHumanCartoon.ts` draws a face with brows, lids, lips, jaw, gaze and blinks from facial action units (`src/internal/polygon-body/`). Repair: delete it from render; declare the face as ordinary geometry and morph channels in its owning package.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

This unit computes, but no `@reference` on its call path (5 internal modules) names the method it uses or the work it comes from. Its docs also do not state how the cost grows and what a limit returns. Repair: cite the published method at the code in `src/internal/polygon-body/prepareCartoonFaceDriver.ts` that applies it (or show it is plain arithmetic), and state origin, unit, valid sizes and cost there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Called through the public name in 8 test blocks, among them "collects the driven face as closed solids across a blink and expression transition" (`internal/polygon-body/createRenderPolygonFigure.test.ts:125`); "moves the pupils during changing gaze and preserves the other face marks and bindings" (`internal/polygon-body/createRenderPolygonFigure.test.ts:422`); "projects visible head-local targets with signed limits and centers a rear gaze" (`internal/polygon-body/prepareCartoonFaceDriver.test.ts:12`). CI job 160235514070 (`unit (rest)`, commit 0c3c9c9833, 2496 of 2496 render tests passed; this call path is unchanged since).

- satisfied: true

# src/scene/skeletal/AutoMovieRenderHumanCartoon.ts#AutoMovieRenderHumanCartoon.supportedUnits

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/scene/skeletal/AutoMovieRenderHumanCartoon.ts` draws a face with brows, lids, lips, jaw, gaze and blinks from facial action units (`src/internal/polygon-body/`). Repair: delete it from render; declare the face as ordinary geometry and morph channels in its owning package.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/polygon-body/CARTOON_ACTION_UNITS.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "uses the public action names and discloses an unsupported external name" (`internal/polygon-body/buildHumanCartoonFace.test.ts:203`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false
