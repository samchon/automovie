# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/influence/prepareInfluence.ts` and the law preparers read laws, links, solids, gravity and tolerance from the caller. The path speaks of bodies and links of any rig, not of a kind.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The stream shear cites NREL (`prepareStream.ts:15`), `fitForces.ts:10-37` cites Burden & Faires (9th ed., ch. 3.4 & ch. 4.1) for cubic Hermite fitting and optimal `ε_mach^(1/3)` finite-difference step (`STEP = 1/8192 s`) with `SIGN_SHORTEST = 1/4096 s`, `MAX_SIGN_SPLITS = 64`, `MAX_DEPTH = 10` returning `IForceFit.miss` on budget exhaustion, `findTurn.ts:3-18` cites Brent (1973, ch. 5), and `SETTLES.ts:1-8` cites Rao (*Mechanical Vibrations*, 6th ed., ch. 2) for dimensionless `SETTLES = 1/4` (`ζ = 0.25`, `exp(-δ) ≈ 0.20`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. All workspaces are made per call or per reader.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Every assumption is told: mass, open solids, drag (`DRAG.ts:5`), the share of settling (`SETTLES.ts:8`, told in `prepareInfluences.ts` for each link that displaces some of a fluid with a surface and states none) and depth (`prepareInfluence.ts:41`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts` rescales length, mass, and time together across `prepare` (fluid, force, impulse), verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IFrameMade.undecided

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A callback declared at `src/services/AutoMoviePhysicsInfluencePreparing.ts:108-115` that takes a second and a doubt of a frame rule. No kind is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

State transfer: the invariant is that each second at which the rule names no single frame is passed on with its doubt (`src/internal/influence/prepareMade.ts:43`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The callback is the caller's. The package keeps no record of it between requests.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

With the callback each such second is handed on with its doubt (`prepareMade.ts`). Without it `isUnheard.ts:9-18` finds a frame whose rule may leave it open, by itself or inside of another, and `prepare` warns once for each statement that a frame is assumed there. The reading of a frame costs the same either way.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts` exercises `IFrameMade.undecided` through `prepare` across length, mass, and time rescalings, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IFrameTold.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A callback declared at `src/services/AutoMoviePhysicsInfluencePreparing.ts:266-270` that writes a frame. No kind is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

State transfer with a stated layout: place, rotation, speed and turning speed, 18 numbers in world axes (`:267-268`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The package reads it per call (`src/internal/influence/prepareFrameReader.ts:21`) and keeps no result between requests.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`prepareFrameReader.ts` validates all 18 entries written by `IFrameTold.read` for finiteness and right-handed 3×3 rotation orthonormality (`|R^T R - I|_max <= 1e-4`, `det(R) > 0`), throwing `RangeError` on invalid frames as documented on `AutoMoviePhysicsInfluencePreparing.IFrameTold.read`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts` rescales units for `IFrameTold.read` and verifies `RangeError` refusal on non-finite, zero, reflected, and non-orthonormal rotation frames, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IPush.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Declared at `src/services/AutoMoviePhysicsInfluencePreparing.ts:448-457` and built at `src/internal/influence/createReader.ts:95-115` from the stated impulse, moment, place and axes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The impulse and moment of the statement are turned into its axes and moved to the origin of the root, a transfer of a wrench between points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

It makes its point, axes and wrench buffers anew on each call, so equal states give equal answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

It applies the declared impulse without a clamp or a tolerance of its own. Assumptions are made and told when `prepare` builds the laws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts` rescales length, mass, and time for `IPush.read`, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
