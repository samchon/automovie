# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.initial

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/fluid-solver/simulateFluidDomain.ts` reads a domain of depths, faces and a clock that the caller admits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`simulateFluidDomain.ts:8-19` cites Arakawa & Lamb 1977 for the staggered C grid and LeVeque 2002 for upwind continuity and positivity limits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

It solves from the authored domain on each call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Step 0 is the authored state. No tolerance is loosened and nothing is clamped by this export.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/physics/AutoMoviePhysicsFluid.test.ts` calls `AutoMoviePhysicsFluid.initial` directly over unrelated basin domains and length rescaling, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.prepareDrops

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/fluid-drops/emitFluidDrops.ts:20` names the emitter surface origin `originY`, naming no object kind.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`emitFluidDrops.ts:11-18` cites uniform-gravity ballistic projectile kinematics (Meriam & Kraige, *Engineering Mechanics: Dynamics*, 8th ed., ch. 2), `FLUID_DROP_JITTER_{X,Y,Z}.ts` document the dimensionless 32-bit ASCII stream-separation salts (`"sprx"`, `"spry"`, `"sprz"`), and `prepareFluidDomainReplay.ts:27-41` states that exceeding the unit-invariant `STEP_HISTORY_BYTES` (64 MiB) storage budget transparently switches to checkpointed `prepareStepStore` replay returning bit-identical states for every reachable step `0..last`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The replay and drop samplers belong to the returned function. No module-level cache.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/physics/AutoMoviePhysicsFluid.ts:59-67` and `prepareFluidDomainReplay.ts:108`, `:173-175` hold the drops at the first or last solvable step outside the domain or after an overflow, with no finding. Repair: return the held state with a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/physics/AutoMoviePhysicsFluid.test.ts` calls `AutoMoviePhysicsFluid.prepareDrops` directly with length and time rescaling, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`). Lack of findings for held drops is recorded under integrity.

- satisfied: true
