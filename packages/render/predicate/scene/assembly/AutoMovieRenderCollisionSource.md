# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.assembly

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 9 internal modules reachable from `readCollisionAssembly` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: MuJoCo. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/collision-inspection/readCollisionAssembly.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls `AutoMovieRenderCollisionSource.assembly` or a delegate of it by name. Repair: test it through the public export on two unrelated inputs, and show why each result without a value has nothing to give.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.assemblyBuilt

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 8 internal modules reachable from `buildCollisionAssemblySource` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/collision-inspection/buildCollisionAssemblySource.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `buildCollisionAssemblySource` is tested directly (`internal/collision-inspection/buildCollisionAssemblySource.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderCollisionSource.assemblyBuilt` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.assemblyContacts

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 76 internal modules reachable from `readCollisionAssemblyContacts` for subject words. Words found: leaf, tree. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/collision-inspection/readCollisionAssemblyContacts.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `readCollisionAssemblyContacts` is tested directly (`internal/collision-inspection/readCollisionAssemblyContacts.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderCollisionSource.assemblyContacts` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.assemblyGroups

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 8 internal modules reachable from `readCollisionAssemblyGroups` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: MuJoCo. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/collision-inspection/readCollisionAssemblyGroups.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `readCollisionAssemblyGroups` is tested directly (`internal/collision-inspection/readCollisionAssemblyGroups.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderCollisionSource.assemblyGroups` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.bindAssembly

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 76 internal modules reachable from `bindCollisionAssembly` for subject words. Words found: leaf, tree. They name traversal trees and walks, view geometry, text characters, geometric feet, tone-curve knees, colour wheels, carried-part riders and the ids of any performing body. Leaf words also name the model instance's `leaves` member, which this unit does not call and which is judged on its own unit. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Bullet, FCL, Jolt Physics. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/collision-inspection/bindCollisionAssembly.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `bindCollisionAssembly` is tested directly (`internal/collision-inspection/bindCollisionAssembly.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderCollisionSource.bindAssembly` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.bindCapsules

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 2 internal modules reachable from `bindCollisionCapsules` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/collision-inspection/bindCollisionCapsules.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "A check then takes each of them as a part of its own."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "names the stretch of a rope" (`internal/inspection-identity/nameFindingSubjects.test.ts:71`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.bindInstances

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 10 internal modules reachable from `bindCollisionInstances` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/collision-inspection/bindCollisionInstances.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "names the copy of a herd and its box alone" (`internal/inspection-identity/nameFindingSubjects.test.ts:43`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.bindIntangible

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 2 internal modules reachable from `bindCollisionIntangible` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/collision-inspection/bindCollisionIntangible.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `bindCollisionIntangible` is tested directly (`internal/collision-inspection/persistentCollisionWorld.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderCollisionSource.bindIntangible` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.bindJointedBody

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 13 internal modules reachable from `bindCollisionJointedBody` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Cited works on its call path: Bullet, MuJoCo. The docs of the unit and of its delegate do not state both how the cost grows and what it returns when a limit ends the work. Repair: state both on `src/internal/collision-inspection/bindCollisionJointedBody.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `bindCollisionJointedBody` is tested directly (`internal/collision-inspection/bindCollisionJointedBody.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderCollisionSource.bindJointedBody` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.bindPolygonBody

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/scene/assembly/AutoMovieRenderCollisionSource.ts` takes `AutoMovieHumanModel.IPolygonContacts` and calls `declareHumanPolygonBody`. Repair: accept a part-exclusion declaration that names no human type, as `bindJointedBody` does, and let the human owner produce it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/polygon-body/declareHumanPolygonBody.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `declareHumanPolygonBody` is tested directly (`internal/polygon-body/declareHumanPolygonBody.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderCollisionSource.bindPolygonBody` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.capsules

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 2 internal modules reachable from `readBoundCollisionCapsules` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/collision-inspection/readBoundCollisionCapsules.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `readBoundCollisionCapsules` is tested directly (`internal/loose-matter/prepareLooseParts.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderCollisionSource.capsules` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.instances

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 2 internal modules reachable from `readBoundCollisionInstances` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/collision-inspection/readBoundCollisionInstances.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `readBoundCollisionInstances` is tested directly (`internal/formation-instancing/buildPopulation.motion.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderCollisionSource.instances` through the public export on two unrelated inputs.

- satisfied: false

# src/scene/assembly/AutoMovieRenderCollisionSource.ts#AutoMovieRenderCollisionSource.jointedBody

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/assembly/AutoMovieRenderCollisionSource.ts` and the 7 internal modules reachable from `readCollisionJointedBody` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/collision-inspection/readCollisionJointedBody.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches no module-level `WeakMap` or `WeakSet` store (per-object metadata and stages are carried via stateless non-enumerable symbol slots/tags via `createSymbolSlot`/`createSymbolTag` on owned objects and explicitly disposed handles), and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

No test calls it through the public name. Its delegate `readCollisionJointedBody` is tested directly (`internal/collision-inspection/readCollisionJointedBody.test.ts`), which leaves the public promise unchecked. Repair: test `AutoMovieRenderCollisionSource.jointedBody` through the public export on two unrelated inputs.

- satisfied: false
