# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.initial

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/fluid-solver/simulateFluidDomain.ts` reads a domain of depths, faces and a clock that the caller admits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The Arakawa C grid and upwind continuity are named (`simulateFluidDomain.ts:8-12`), but no work is cited. Repair: cite both.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

It solves from the authored domain on each call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Step 0 is the authored state. No tolerance is loosened and nothing is clamped by this export.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

No test calls `AutoMoviePhysicsFluid.initial`. Repair: add a case over two unrelated domains and unit rescalings. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.prepareDrops

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/fluid-drops/emitFluidDrops.ts:20` names the origin of an emitter `nozzleY`, a kind of object. Repair: name it for the emitter's origin.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

No work is cited for the drop motion, the seed salts (`FLUID_DROP_JITTER_X.ts` and its two neighbours) have no stated origin, and the history budget `STEP_HISTORY_BYTES` (`prepareFluidDomainReplay.ts:80`) does not say what a reader gets beyond it in scaled terms. Repair: state each.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The replay and drop samplers belong to the returned function. No module-level cache.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/physics/AutoMoviePhysicsFluid.ts:59-67` and `prepareFluidDomainReplay.ts:108`, `:173-175` hold the drops at the first or last solvable step outside the domain or after an overflow, with no finding. Repair: return the held state with a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

It is reached by a test only at `src/internal/fluid-features/prepareFluidFeature.test.ts:125`, with no rescaling. Repair: add direct cases through the public export. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
