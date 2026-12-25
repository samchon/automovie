# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/influence/prepareInfluence.ts` and the law preparers read laws, links, solids, gravity and tolerance from the caller. The path speaks of bodies and links of any rig, not of a kind.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The stream shear cites NREL (`prepareStream.ts:15`), but the constants of the force fitting, jump finding and turn finding (`fitForces.ts`, `findTurn.ts`) and `SETTLES = 1/4` (`prepareFluidLaw.ts:24`) name no law or work. Repair: give each an origin and unit, and what is returned when its budget ends.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. All workspaces are made per call or per reader.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`prepareFluidLaw.ts:216` takes `SETTLES` when the caller states none and tells no finding. Assumed mass, solids, drag (`DRAG.ts:5`) and depth (`prepareInfluence.ts:41`) are told. Repair: tell this choice too.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts` now rescales length, mass, and time together across `prepare` (fluid, force, impulse), but has not been run on CI on the current head. Repair: run CI on the current head.

- satisfied: false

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

`:110` says that without this callback nobody is told, while the rule assumes a frame (`prepareMade.ts:43`). The assumption then has no finding. Repair: tell it in the findings whether or not the callback is given.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts` now exercises `IFrameMade.undecided` through `prepare` across length, mass, and time rescalings, but has not been run on CI on the current head. Repair: run CI on the current head.

- satisfied: false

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

`prepareFrameReader.ts:21` uses what the callback wrote without a check. A non-finite or non-orthonormal frame reaches the forces with no finding. Repair: check it and tell what is refused.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts` now rescales units for `IFrameTold.read`, while non-finite/non-orthonormal frame refusal remains open under C4 and CI has not run on the current head. Repair: add frame validation and run CI.

- satisfied: false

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

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts` now rescales length, mass, and time for `IPush.read`, but has not been run on CI on the current head. Repair: run CI on the current head.

- satisfied: false
