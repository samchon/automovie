# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.ILagrangianFrame.sampleInto

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Closed-form sinusoid displacement, the Gerstner sum of Tessendorf section 4.1 and Finch, GPU Gems section 1.2.3, cited at `src/fluid/AutoMoviePhysicsFluidWaves.ts:127-128`. It has no tolerance of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

It reads arrays made once per prepared sea and keeps nothing between calls. Equal inputs write equal values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

No tolerance and no solve: a phase that no number holds, or a position or normal that the format of its buffer does not hold, throws `RangeError` before anything is written (`src/internal/fluid-waves/prepareWaveSum.ts:350-354`, `:421-443`), as the doc states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` covers rescaled seas with a second gravity (`sL`, `sT`, `g * sL / sT²`) through `lagrangian.sampleInto`, and `src/internal/fluid-waves/prepareWaveSum.test.ts` writes points beyond binary32 along each axis into buffers of both formats, with and without a normal.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The inverse cites Tessendorf eqs. 29-30 and Boyd and Vandenberghe section 10.3 (`prepareWaveSum.ts:53`, `:138`), deriving all position and height bounds from dimensionless ratios `PLACE_RATIO = 1e-3`, `PHASE = π/360`, and `SURFACE_RATIO = 5e-5` (half of the `1e-4` binary32 surface export budget) scaled by the sea's characteristic crest height `seaScale`, so every tolerance rescales linearly under length-unit changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

Its scratch arrays belong to one prepared sea and are refilled for every read, so no result depends on an earlier one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`prepareWaveSum.ts` returns only when the Newton residual meets `residual <= target` and throws `RangeError` whenever the inverse stalls above `target`, verified in targeted local Vitest (`23/23` across 12 files).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` covers rescaled seas with a second gravity (`sL`, `sT`, `g * sL / sT²`) across `prepare`, `at`, `frame`, `ground`, `particle`, and `lagrangian.sampleInto` plus refused `NaN` inputs, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The inverse cites Tessendorf eqs. 29-30 and Boyd and Vandenberghe section 10.3 (`prepareWaveSum.ts:53`, `:138`), deriving all position and height bounds from dimensionless ratios `PLACE_RATIO = 1e-3`, `PHASE = π/360`, and `SURFACE_RATIO = 5e-5` (half of the `1e-4` binary32 surface export budget) scaled by the sea's characteristic crest height `seaScale`, so every tolerance rescales linearly under length-unit changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The bound phases are a new array per frame. Equal inputs give equal samples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`prepareWaveSum.ts` returns only when the Newton residual meets `residual <= target` and throws `RangeError` whenever the inverse stalls above `target`, verified in targeted local Vitest (`23/23` across 12 files).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` covers rescaled seas with a second gravity (`sL`, `sT`, `g * sL / sT²`) across `prepare`, `at`, `frame`, `ground`, `particle`, and `lagrangian.sampleInto` plus refused `NaN` inputs, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.ground

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The inverse cites Tessendorf eqs. 29-30 and Boyd and Vandenberghe section 10.3 (`prepareWaveSum.ts:53`, `:138`), deriving all position and height bounds from dimensionless ratios `PLACE_RATIO = 1e-3`, `PHASE = π/360`, and `SURFACE_RATIO = 5e-5` (half of the `1e-4` binary32 surface export budget) scaled by the sea's characteristic crest height `seaScale`, so every tolerance rescales linearly under length-unit changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The bound phases are a new array per ground. The scratch arrays are refilled for every read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`prepareWaveSum.ts` returns only when the Newton residual meets `residual <= target` and throws `RangeError` whenever the inverse stalls above `target`, verified in targeted local Vitest (`23/23` across 12 files).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` covers rescaled seas with a second gravity (`sL`, `sT`, `g * sL / sT²`) across `prepare`, `at`, `frame`, `ground`, `particle`, and `lagrangian.sampleInto` plus refused `NaN` inputs, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.lagrangian

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Closed-form sinusoid displacement, the Gerstner sum of Tessendorf section 4.1 and Finch, GPU Gems section 1.2.3, cited at `src/fluid/AutoMoviePhysicsFluidWaves.ts:127-128`. It has no tolerance of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

It makes a new phase array per bound second and keeps no cross-call state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

No tolerance and no solve: an unrepresentable phase, position or normal throws `RangeError`, as the doc states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` covers rescaled seas with a second gravity (`sL`, `sT`, `g * sL / sT²`) across `prepare`, `at`, `frame`, `ground`, `particle`, and `lagrangian.sampleInto` plus refused `NaN` inputs, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.particle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Closed-form sinusoid displacement, the Gerstner sum of Tessendorf section 4.1 and Finch, GPU Gems section 1.2.3, cited at `src/fluid/AutoMoviePhysicsFluidWaves.ts:127-128`. It has no tolerance of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

Its scratch arrays are refilled on every call, and it returns a new point.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

No tolerance and no solve: an unrepresentable phase, position or normal throws `RangeError`, as the doc states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` covers rescaled seas with a second gravity (`sL`, `sT`, `g * sL / sT²`) across `prepare`, `at`, `frame`, `ground`, `particle`, and `lagrangian.sampleInto` plus refused `NaN` inputs, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The inverse cites Tessendorf eqs. 29-30 and Boyd and Vandenberghe section 10.3 (`prepareWaveSum.ts:53`, `:138`), deriving all position and height bounds from dimensionless ratios `PLACE_RATIO = 1e-3`, `PHASE = π/360`, and `SURFACE_RATIO = 5e-5` (half of the `1e-4` binary32 surface export budget) scaled by the sea's characteristic crest height `seaScale`, so every tolerance rescales linearly under length-unit changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A prepared sea belongs to its caller. No module-level cache.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/fluid-waves/prepareFluidWaves.ts` refuses non-finite (`NaN`/`Infinity`) gravity, sea level, wind speed, shortest wavelength, choppiness, amplitude, length, direction, phase, and steepness. A choppiness at which the crests of a wind sea could fold is limited to the greatest it can have, and a warning names both (`:147-167`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` covers rescaled seas with a second gravity (`sL`, `sT`, `g * sL / sT²`) and refused inputs, and `src/internal/fluid-waves/prepareFluidWaves.test.ts` reads the greatest choppiness of a rough sea at two scales of length and checks that a sea that states it is played in silence.

- satisfied: true
