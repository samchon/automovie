# src/services/AutoMoviePhysicsContentsWeighing.ts#AutoMoviePhysicsContentsWeighing.weigh

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path is `src/services/AutoMoviePhysicsContentsWeighing.ts:37-43` to `src/internal/contents-weighing/fillLink.ts`. It reads rooms, channels and materials that the rig declares. No kind of vessel or body is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`fillLink.ts:8-27` cites Goldstein, Poole & Safko, Classical Mechanics, 3rd ed., Ch. 5 for additivity of mass, first moment, and parallel-axis inertia tensors, and derives `ROUNDING = 16 * Number.EPSILON` from the ~8 multiply-add roundings when removing and re-adding interpolated room rows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache or mutable state. The load is built anew for each link, and the order of rooms changes the sums only by rounding, as the doc states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Link lookup in `AutoMoviePhysicsContentsWeighing.ts:39-43` and channel lookup in `fillLink.ts:35-39` are now indexed in `O(L)` and `O(C)` per call. However, `fillLink.ts:109-112` still zeroes near-rounding residual mass and missing channels/links still emit no finding because the public signature returns `readonly IAutoMovieRigMass[]` rather than a result with findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsContentsWeighing.test.ts` has four cases on one synthetic rig. It has no unit rescaling, no second unrelated rig and no tilted axes. Repair: add them through `weigh`. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsContentsWeighing.ts#AutoMoviePhysicsContentsWeighing.IProps.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A callback from a coordinate number to its value (`src/services/AutoMoviePhysicsContentsWeighing.ts:18-22`). It names no body or object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Pure state transfer: the invariant is that it gives the value of the numbered coordinate at the asked second, in metres, degrees or a share, as `:19-20` states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A declaration that the caller implements. The package keeps neither the function nor its results.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

The declaration adds no clamp and no tolerance. What the package does with a missing channel is recorded under `weigh`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

No test varies this callback across unit rescalings or unrelated rigs; `src/services/AutoMoviePhysicsContentsWeighing.test.ts:10` passes it for one rig. Repair: cover it with the cases asked for under `weigh`. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
