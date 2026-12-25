# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.ILagrangianFrame.sampleInto

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Closed-form sinusoid displacement, the Gerstner sum of Tessendorf section 4.1 and Finch, GPU Gems section 1.2.3, cited at `src/fluid/AutoMoviePhysicsFluidWaves.ts:125-126`. It has no tolerance of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

It reads arrays made once per prepared sea and keeps nothing between calls. Equal inputs write equal values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

No tolerance and no solve: an unrepresentable phase, position or normal throws `RangeError`, as the doc states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` and `src/internal/fluid-waves/prepareWaveSum.test.ts` use one gravity, 9.80665, and no rescaling of length and time, and no case gives `NaN` input. Repair: add rescaled seas, a second gravity and the refused inputs through the public export. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The inverse cites Tessendorf eqs. 29-30 and Boyd and Vandenberghe section 10.3 (`prepareWaveSum.ts:51`, `:127`), but `PLACE = 0.001 m` and `SURFACE = 5e-5` (`prepareWaveSum.ts:433-441`) are absolute budgets that do not rescale with the sea, and the 1e-4 budget they halve has no stated origin. Repair: derive them from the request's scale or a tolerance that it gives.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

Its scratch arrays belong to one prepared sea and are refilled for every read, so no result depends on an earlier one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`prepareWaveSum.ts:171-177` accepts a residual above the target `target` when it is within the looser `tolerance`, with no finding. Refusal beyond that is a `RangeError`. Repair: meet the target or tell the miss.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` and `src/internal/fluid-waves/prepareWaveSum.test.ts` use one gravity, 9.80665, and no rescaling of length and time, and no case gives `NaN` input. Repair: add rescaled seas, a second gravity and the refused inputs through the public export. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The inverse cites Tessendorf eqs. 29-30 and Boyd and Vandenberghe section 10.3 (`prepareWaveSum.ts:51`, `:127`), but `PLACE = 0.001 m` and `SURFACE = 5e-5` (`prepareWaveSum.ts:433-441`) are absolute budgets that do not rescale with the sea, and the 1e-4 budget they halve has no stated origin. Repair: derive them from the request's scale or a tolerance that it gives.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The bound phases are a new array per frame. Equal inputs give equal samples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`prepareWaveSum.ts:171-177` accepts a residual above the target `target` when it is within the looser `tolerance`, with no finding. Refusal beyond that is a `RangeError`. Repair: meet the target or tell the miss.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` and `src/internal/fluid-waves/prepareWaveSum.test.ts` use one gravity, 9.80665, and no rescaling of length and time, and no case gives `NaN` input. Repair: add rescaled seas, a second gravity and the refused inputs through the public export. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.ground

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The inverse cites Tessendorf eqs. 29-30 and Boyd and Vandenberghe section 10.3 (`prepareWaveSum.ts:51`, `:127`), but `PLACE = 0.001 m` and `SURFACE = 5e-5` (`prepareWaveSum.ts:433-441`) are absolute budgets that do not rescale with the sea, and the 1e-4 budget they halve has no stated origin. Repair: derive them from the request's scale or a tolerance that it gives.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The bound phases are a new array per ground. The scratch arrays are refilled for every read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`prepareWaveSum.ts:171-177` accepts a residual above the target `target` when it is within the looser `tolerance`, with no finding. Refusal beyond that is a `RangeError`. Repair: meet the target or tell the miss.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` and `src/internal/fluid-waves/prepareWaveSum.test.ts` use one gravity, 9.80665, and no rescaling of length and time, and no case gives `NaN` input. Repair: add rescaled seas, a second gravity and the refused inputs through the public export. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.lagrangian

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Closed-form sinusoid displacement, the Gerstner sum of Tessendorf section 4.1 and Finch, GPU Gems section 1.2.3, cited at `src/fluid/AutoMoviePhysicsFluidWaves.ts:125-126`. It has no tolerance of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

It makes a new phase array per bound second and keeps no cross-call state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

No tolerance and no solve: an unrepresentable phase, position or normal throws `RangeError`, as the doc states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` and `src/internal/fluid-waves/prepareWaveSum.test.ts` use one gravity, 9.80665, and no rescaling of length and time, and no case gives `NaN` input. Repair: add rescaled seas, a second gravity and the refused inputs through the public export. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.particle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Closed-form sinusoid displacement, the Gerstner sum of Tessendorf section 4.1 and Finch, GPU Gems section 1.2.3, cited at `src/fluid/AutoMoviePhysicsFluidWaves.ts:125-126`. It has no tolerance of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

Its scratch arrays are refilled on every call, and it returns a new point.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

No tolerance and no solve: an unrepresentable phase, position or normal throws `RangeError`, as the doc states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` and `src/internal/fluid-waves/prepareWaveSum.test.ts` use one gravity, 9.80665, and no rescaling of length and time, and no case gives `NaN` input. Repair: add rescaled seas, a second gravity and the refused inputs through the public export. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path reads waves or a wind sea, a gravity, plan points and seconds. It speaks of a fluid surface, not of a body, action or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The inverse cites Tessendorf eqs. 29-30 and Boyd and Vandenberghe section 10.3 (`prepareWaveSum.ts:51`, `:127`), but `PLACE = 0.001 m` and `SURFACE = 5e-5` (`prepareWaveSum.ts:433-441`) are absolute budgets that do not rescale with the sea, and the 1e-4 budget they halve has no stated origin. Repair: derive them from the request's scale or a tolerance that it gives.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A prepared sea belongs to its caller. No module-level cache.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/fluid-waves/prepareFluidWaves.ts` now refuses non-finite (`NaN`/`Infinity`) gravity, sea level, wind speed, shortest wavelength, choppiness, amplitude, length, direction, phase, and steepness, but `:126-127` still limits the choppiness of a wind sea without a finding. Repair: tell the limited choppiness.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/fluid/AutoMoviePhysicsFluidWaves.test.ts` and `src/internal/fluid-waves/prepareWaveSum.test.ts` use one gravity, 9.80665, and no rescaling of length and time, and no case gives `NaN` input. Repair: add rescaled seas, a second gravity and the refused inputs through the public export. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
