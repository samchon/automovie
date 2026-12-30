# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.circularSecondMoment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare normal and extreme radii against the circular-section formula, including the fallback and results consumed by hinge stiffness.

`@automovie/physics` owns computing the second moment of area `I = pi r^4 / 4` (m^4) of a solid circular cross-section for elastic beam stiffness (`src/services/AutoMoviePhysicsBeamMechanics.ts#circularSecondMoment`, delegating to `src/internal/beam-mechanics/measureCircularSection.ts`). The result traces directly to caller `radius`, returning a `range` finding with `value: null` if `radius <= 0` or `I` overflows binary64. It serves arbitrary positive scales (`r = 1e77` tested) without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsBeamMechanics.test.ts` passed (`15/15`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `measureCircularSection.ts` (`15/15` passed): valid finite positive `radius` whose `I` stays representable returns `{ success: true, value }` directly with overflow-aware ordering `(pi / 4) * r^2 * r^2` without allocating `measureProperty` validation tuples or closures, entering `measureProperty` only on invalid or overflowing inputs.
- Physical response: Reviewed and applied; exact closed-form section constant with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; static cross-section property.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; exact analytical formula `pi r^4 / 4`, scaling as `sL^4` within `1e-12` and refusing overflow (`1e100`, `Infinity`) with `range` findings.
- Total cost: Reviewed and applied in `measureCircularSection.ts` (`15/15` passed): O(1) arithmetic with direct fast-path return (0 `measureProperty` tuple/closure allocations on valid representable inputs).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`circularSecondMoment` is an O(1) closed-form scalar formula where direct evaluation without preparation or caching is strictly cheaper than keying or storing results, with no global cache. `src/services/AutoMoviePhysicsBeamMechanics.test.ts` (`15/15`) verifies `restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work`.

- satisfied: false

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.hingeStiffness

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare the uniform section with the tapered limit and check small radii where an intermediate fourth power can vanish.

`@automovie/physics` owns computing the equivalent base torsional hinge stiffness `k = 3 E I (t / r) / L` (N m/rad) of a linearly tapered round Euler-Bernoulli cantilever matching tip deflection under a transverse tip load (Habel, Kusternig, and Wimmer 2009, eq. 16; `src/internal/beam-mechanics/taperedBeamHingeStiffness.ts`). Every input (`length`, `radius`, `tip`, `stiffness`) comes from the caller and yields either `k` or `range` findings for all invalid fields, serving arbitrary positive tapered beams and dimensional rescalings (`sM * sL^2 / sT^2`) without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsBeamMechanics.test.ts` passed (`15/15`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `taperedBeamHingeStiffness.ts` (`15/15` passed): normal-range valid inputs (`2^-128..2^128`) cancel `radius^4 / radius` algebraically via `(3 * Math.PI / 4) * (stiffness * radius) * (tip * radius) * (radius / length)` and return `{ success: true, value }` directly without allocating `measureProperty` tuples or closures, while extreme scales (`2^280`, `2^-280`) fall back to `binaryExponent` rescaling and invalid inputs report all field errors in order.
- Physical response: Reviewed and applied; exact closed-form equivalent stiffness with 0 simulation starts.
- Coupling: Reviewed and inapplicable; single-beam constant (0 coupled groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; scalar stiffness calculation.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; exact analytical tip-deflection match for linearly tapered round cantilevers (`length = Infinity` yields `k = 0`, `stiffness = Infinity` refuses overflow, matches 20,000-step numerical integration within `0.001`).
- Total cost: Reviewed and applied in `taperedBeamHingeStiffness.ts` (`15/15` passed): O(1) arithmetic with cancelled `radius^4 / radius` and direct normal-range fast path (0 `measureProperty` tuple/closure allocations), replacing numerical integration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`hingeStiffness` is a stateless O(1) closed-form calculation where direct evaluation is cheaper than storing results. `beamHinge` calls `taperedBeamHingeStiffness` once and passes `stiffness` directly to `criticalHingeDamping` without recomputation, with no global cache, and `src/services/AutoMoviePhysicsBeamMechanics.test.ts` (`15/15`) verifies `restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work` against fresh `structuredClone(beamInput)`.

- satisfied: false

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.criticalDamping

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Check the stiffness and inertia product at both exponent limits and the zero response through the hinge consumer.

`@automovie/physics` owns computing viscous torsional damping `c = 2 zeta sqrt(k J)` (N m s/rad) for a 1-DOF rotational spring-inertia hinge (`src/internal/beam-mechanics/criticalHingeDamping.ts`, Rao Ch. 2). Every calculation traces to caller `stiffness`, `inertia`, and `damping`, distinguishing valid `damping === 0` (`c = 0`) from invalid inputs and overflowing products across extreme scales (`1e200`, `1e-200`) and dimensional rescalings (`sM * sL^2 / sT`) with no subject-specific branches. Full unit file `src/services/AutoMoviePhysicsBeamMechanics.test.ts` passed (`15/15`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `criticalHingeDamping.ts` (`15/15` passed): short-circuits `damping === 0` directly to `{ success: true, value: 0 }` before calling `Math.sqrt` or `measureProperty`, evaluates valid finite positive inputs via split `sqrt(k) * sqrt(J)` with sorted `[lo, mid, hi]` multiplication directly without `measureProperty` tuple/closure allocation, and falls through to `measureProperty` only on invalid or overflowing inputs.
- Physical response: Reviewed and applied; exact closed-form oscillator damping with 0 simulation starts.
- Coupling: Reviewed and inapplicable; single-hinge scalar (0 coupled groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; scalar damping constant.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; exact formula `2 zeta sqrt(k J)` preserving `1e200` and `1e-200` within `1e-12` relative error.
- Total cost: Reviewed and applied in `criticalHingeDamping.ts` (`15/15` passed): O(1) arithmetic with direct fast-path return (0 `measureProperty` tuple/closure allocations and 0 square roots on `damping === 0`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`criticalDamping` is a stateless O(1) closed-form calculation where direct evaluation is cheaper than caching. `beamHinge` invokes it at most once from already-computed `stiffness` and `inertia`, with no global cache, and `src/services/AutoMoviePhysicsBeamMechanics.test.ts` (`15/15`) verifies `restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work` against fresh `structuredClone(dampInput)`.

- satisfied: false

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.subtreeTurningInertia

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Move a mass between a carried branch and a sibling and restore it. Count visited links and actual mass reads alongside the resulting inertia.

`@automovie/physics` owns aggregating rotational inertia (kg m^2) of a rig link and its carried subtree about an axis through `link`'s origin (`src/internal/beam-mechanics/subtreeTurningInertia.ts`, Goldstein Ch. 5 tensor projection + parallel-axis theorem). Every calculation traces to `link`, `axis`, `joints`, and `links`: BFS collects carried link frames relative to `link`, projects each tensor onto `R^T unitAxis`, and adds `mass * |unitAxis x r|^2`, reporting missing masses as `missing` warnings and invalid axes/masses/overflows as `range` errors with `value: null`. It serves arbitrary acyclic or cyclic joint graphs, joint orderings, rotated tensors, and unit rescalings without subject-specific branches, enforcing both positive semidefiniteness and the rigid-body triangle inequality (`I_1 + I_2 >= I_3` via `((tr I) E - 2 I)` PSD) while accepting boundary rods and plates. Full unit file `src/services/AutoMoviePhysicsBeamMechanics.test.ts` passed (`15/15`, with physical `(2.5, 2, 4)` rotated-tensor control plus explicit refusal of `(1, 2, 4)` and rotated triangle-violating tensors).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `subtreeTurningInertia.ts` (`15/15` passed): BFS visits only links reachable from `props.link` with cycle guard `frames.has(joint.child)`, `masses` indexes only carried links in `frames` (`reads === 1` among `N = 8, 16` links, without `props.links.map`), `IDENTITY` skips rotation while non-identity links use `prepareLocalDirection` instead of inverting the transform, and `isValidMass` checks diagonal triangle inequality via Dekker/Knuth `exactSumAtLeast` with 0 BigInt allocations and screens well-conditioned off-diagonal tensors before exact dyadic BigInt fallback.
- Physical response: Reviewed and applied; exact closed-form BFS transform composition and rigid-body inertia projection with 0 simulation starts.
- Coupling: Reviewed and inapplicable; static subtree inertia aggregation (0 coupled dynamic groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; rest-pose inertia query.
- Contact and convergence: Reviewed and applied in `subtreeTurningInertia.ts` (`15/15` passed): 0 solver rounds, handles cyclic graphs, overflowing axes and sums, validates full positive-semidefinite inertia tensors via `binary64SumProductsSign` (rejecting overflowed tensors via `overflowsBinary64`), and certifies the rigid-body triangle inequality `((tr I) E - 2 I)` PSD via `exactSumAtLeast`, normalized `16 * Number.EPSILON` screen, and exact dyadic `BigInt` fallback (explicitly refusing `(1, 2, 4)` and rotated `(0.9, 2, 3.1)` while accepting boundary rods, flat plates, rotated plates, and physical `(2.5, 2, 4)`).
- Approximation: Reviewed and inapplicable; exact parallel-axis and tensor projection formula.
- Total cost: Reviewed and applied in `subtreeTurningInertia.ts` (`15/15` passed): `O(V + E)` over the rig reading only carried link masses (`reads === 1` guarded at `N = 8, 16`) without whole-rig `props.links.map`, per-link transform inversions, or BigInt allocations on diagonal/well-conditioned tensors, releasing temporary maps on return.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`subtreeTurningInertia` computes carried frames and turning inertia in one BFS pass without duplicating traversal across helpers and discards temporary maps on return, with no global cache. Direct per-request BFS is justified by the stateless public `subtreeTurningInertia(props)` contract without introducing a forbidden global cache, and `src/services/AutoMoviePhysicsBeamMechanics.test.ts` (`15/15`) verifies `reads only carried masses among 8/16 link declarations` and `restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work` against fresh inputs.

- satisfied: false

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.beamHinge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare the composite result to independently computed stiffness, turning inertia and damping after a subtree change. Account for the complete traversal.

`@automovie/physics` owns combining tapered beam stiffness, carried subtree turning inertia, and viscous critical damping into one `IBeamHinge` (`{ stiffness, inertia, damping, friction: 0 }`) with all findings reported together (`src/internal/beam-mechanics/prepareBeamHinge.ts`). Every output traces directly to `taperedBeamHingeStiffness(props)`, `subtreeTurningInertia(props)`, and (when `stiffness !== null && inertia !== null && inertia > 0`) `criticalHingeDamping`, setting `damping = 0` when `inertia === 0 && props.damping >= 0` and preserving partial fallbacks on errors or missing masses. It serves arbitrary valid tapered beam hinges across rigs and unit scales without subject-specific branches, inheriting full PSD and rigid-body triangle-inequality enforcement from `subtreeTurningInertia.ts`. Full unit file `src/services/AutoMoviePhysicsBeamMechanics.test.ts` passed (`15/15`, verifying refusal of `(1, 2, 4)` and rotated triangle-violating tensors in `beamHinge`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied (`15/15` passed): skips `criticalHingeDamping` whenever `stiffness === null`, `inertia === null`, or `inertia === 0` while still checking `props.damping >= 0`, reads only carried link masses (`reads === 1` among `N = 8, 16` links), and inherits the direct fast paths in `taperedBeamHingeStiffness` and `criticalHingeDamping`.
- Physical response: Reviewed and applied; closed-form joint spring/damper derivation with 0 simulation starts.
- Coupling: Reviewed and inapplicable; single hinge parameterization (0 coupled groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; rest-pose hinge parameters.
- Contact and convergence: Reviewed and applied (`15/15` passed): 0 solver rounds, collects all 6 independent range errors, distinguishes `inertia === 0` (`damping = 0`) from `inertia === null` (`missing` warning), and refuses non-PSD and triangle-inequality-violating inertia tensors (`(1, 2, 4)` and rotated `(0.9, 2, 3.1)`) with `range` findings.
- Approximation: Reviewed and applied; exact composition of tapered cantilever stiffness, parallel-axis inertia, and 1-DOF critical damping.
- Total cost: Reviewed and applied (`15/15` passed): `O(V + E)` dominated by `subtreeTurningInertia` with `reads === 1` guarded at `N = 8, 16` and zero BigInt allocations on diagonal or well-conditioned tensors.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`beamHinge` evaluates `stiffness` once, `inertia` once, and `damping` at most once from those values, gathering all findings through one `createFindingReport` with zero duplicate calculations and zero global caches. `src/services/AutoMoviePhysicsBeamMechanics.test.ts` (`15/15`) verifies `restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work` at `N = 8, 16` against fresh `beamHinge(...)` inputs.

- satisfied: false
