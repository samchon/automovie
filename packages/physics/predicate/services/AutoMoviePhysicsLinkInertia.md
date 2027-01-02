# src/services/AutoMoviePhysicsLinkInertia.ts#AutoMoviePhysicsLinkInertia.atRest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`atRest` forwards the caller's fill table and rest channel values to `src/internal/link-inertia/contentsAtRest.ts#contentsAtRest`. It returns rigid part records at the rig's rest pose in fill-row order in the model frame, with absent channels contributing zero. All rows, masses, centres and fill values come from caller inputs; no branch names a subject.

Physics owns rest-mass contribution resolution; the operation produces static mass data, not animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Only fill rows and channels declared by the caller are visited; absent channel ids contribute zero without channel lookup; an empty fill allocates no parts.
- Animation separation: Reviewed and applied. The computation is algebraic for one rest state; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Contributions are expressed in one model frame; no moving carrier or coupling group exists.
- Clearance pruning: Reviewed and inapplicable. No spatial query or collision pair occurs.
- Continuous clearance: Reviewed and inapplicable. Rest properties are time-independent.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. Channel values are read at their stated rest values; interpolation follows the declared fill rows in increasing share order, and each row's mass/centre/inertia contribution is accumulated directly in the model frame.
- Total cost: Reviewed and applied. O(rows + declared channel lookups) work with one part record per active row; no spatial hierarchy or repeated scan of channels.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads the caller's fill/rest data and keeps nothing; edits or undo produce fresh parts from the new values, and no cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsLinkInertia.ts#AutoMoviePhysicsLinkInertia.combine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`combine` forwards the caller's rigid sub-parts to `src/internal/link-inertia/combineLinkMass.ts#combineLinkMass`. It returns total mass, mass-weighted centre and parallel-axis composite inertia tensor in their common frame; empty parts or zero total mass return zero mass, origin centre and zero inertia. Inputs are all caller parts in one frame; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One pass sums mass, first moments and inertia terms; empty/zero-mass cases return canonical zero without extra branches per axis.
- Animation separation: Reviewed and applied. Static composite mass calculation; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. All parts are supplied in one common frame, so there is no relative-frame coupling or carrier re-simulation.
- Clearance pruning: Reviewed and inapplicable. No spatial query exists.
- Continuous clearance: Reviewed and inapplicable. The mass properties are static.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. Parallel-axis composition uses direct binary64 sums in declared part order; no fitting or interpolation is used, and cancellation at zero total mass is handled by the explicit zero return.
- Total cost: Reviewed and applied. For n parts one linear pass with few scalar operations per part and constant accumulator storage; no per-part object allocation beyond result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads parts and retains nothing; edit/undo gives fresh composite values. No cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsLinkInertia.ts#AutoMoviePhysicsLinkInertia.isRigid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`isRigid` forwards moments and products to `src/internal/rigid-inertia/isRigidInertia.ts#isRigidInertia`. It tells whether a rigid body can have those six inertia entries: no principal moment below zero or above the sum of the other two, admitting a violation explainable by rounding and never reading the mass. Inputs are caller tensor entries; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Six entries are read once; one semidefinite check on `trace/2 * I - tensor` decides both nonnegativity and triangle inequality without an eigensolver.
- Animation separation: Reviewed and applied. Tensor admission only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One tensor is judged in its own frame with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No spatial query occurs.
- Continuous clearance: Reviewed and inapplicable. Static tensor property.
- Geometric refinement: Reviewed and applied to tensor admission. The pivoted check admits violations up to 256 epsilons of the largest entry, derived from rotation/shift rounding of rods and plates; a tensor beyond that margin is refused, so rounded physical tensors are not rejected while impossible tensors are not accepted.
- Approximation: Reviewed and applied to the rounding margin; the decision is exact outside the declared epsilon admission and no fit is used.
- Total cost: Reviewed and applied. Constant number of scalar operations and no allocation; no exact integer arithmetic is required.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless calculation from supplied entries; no retained state or cache.

- satisfied: true
