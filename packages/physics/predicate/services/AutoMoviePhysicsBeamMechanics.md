# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.circularSecondMoment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`circularSecondMoment` forwards the caller's radius to `src/internal/beam-mechanics/measureCircularSection.ts#measureCircularSection`, which evaluates `src/internal/beam-mechanics/circularSecondMoment.ts#circularSecondMoment` for `I = pi * r^4 / 4`. A nonpositive radius, or a positive radius whose moment overflows or rounds to zero, returns a range finding. Every input is the caller's radius and no branch names a subject.

Physics owns the section second moment law; the same helper serves other beam calculations and Geometry supplies only public math helpers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An admitted radius takes a fixed number of multiplications and allocates no input list; a nonpositive radius evaluates no formula.
- Animation separation: Reviewed and applied. The formula is closed form; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One section is read with no coupling or reaction group.
- Clearance pruning: Reviewed and inapplicable. No candidate pair exists.
- Continuous clearance: Reviewed and inapplicable. The section does not move.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and inapplicable. The formula is evaluated directly; roundings remain below a few ulps of a normal result and no interpolation or fit is used.
- Total cost: Reviewed and applied. One evaluation serves each request, refused or not; the factor constants are applied before the final multiplication to keep large radii representable without exponent splitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No input is retained and no hierarchy is prepared; the value depends only on the current radius, so an edit and undo reproduce a fresh result. No global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.hingeStiffness

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`hingeStiffness` forwards the caller's tapered beam to `src/internal/beam-mechanics/taperedBeamHingeStiffness.ts#taperedBeamHingeStiffness`, which admits the inputs and evaluates `src/internal/beam-mechanics/cantileverHingeStiffness.ts#cantileverHingeStiffness` for `k = 3 E I (tip/radius) / L`. It reads only length, base radius, tip radius and Young's modulus, serving any round tapered beam. Invalid magnitudes return one range finding each in declared order; an infinite length gives zero as the limit. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid inputs evaluate no law; ordinary inputs use one product and exponent decomposition only when magnitudes fall outside the normal range.
- Animation separation: Reviewed and applied. The closed-form stiffness replaces a deflection integral; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One beam is read with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pair exists.
- Continuous clearance: Reviewed and inapplicable. The result is a static beam property.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied to the declared reduced model. With radius linear from tip t to base r, the unit tip deflection integral equals the closed form and the hinge keeps the exact Euler-Bernoulli tip deflection; the bent shape is not promised. Roundings remain within a few ulps on both normal and split paths.
- Total cost: Reviewed and applied. One evaluation per beam serves each request, refused or not; a numerical integral of n sections would evaluate n sections.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/beam-mechanics/prepareBeamHinges.ts#prepareBeamHinges` computes each stiffness once and passes it to damping; no input survives the call, so edits restore fresh findings. No cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.criticalDamping

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`criticalDamping` forwards stiffness, inertia and damping ratio to `src/internal/beam-mechanics/criticalHingeDamping.ts#criticalHingeDamping`, evaluating `c = 2 * zeta * sqrt(k * J)`. Invalid inputs produce one range finding each; zero stiffness or inertia gives zero damping, and a positive ratio whose damping overflows or rounds to zero returns a range finding. The operation serves any single-degree-of-freedom hinge and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid inputs and a zero ratio avoid the square root; other inputs take two roots on normal paths.
- Animation separation: Reviewed and applied. The damping law is closed form; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One hinge axis is read with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pair exists.
- Continuous clearance: Reviewed and inapplicable. The result is time-independent.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and inapplicable. The law is evaluated directly; factors are ordered so intermediate values stay in range, and roundings remain within a few ulps.
- Total cost: Reviewed and applied. At most two roots serve each hinge on the normal path; a single root of the product would lose range protection from the two-root path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each hinge consumes its already measured stiffness and inertia at most once; no state survives the call, so edited or restored ratios produce fresh values and findings. No cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.subtreeTurningInertia

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`subtreeTurningInertia` forwards the root link, axis, joint edges and link mass records to `src/internal/beam-mechanics/subtreeTurningInertia.ts#subtreeTurningInertia`, composing carried mass and projecting it onto the axis through the root origin. It serves any joint graph; each reachable link counts once even with multiple parents or cycles. Missing masses produce warnings and invalid axes or mass tensors produce range errors, each leaving inertia null; findings list a link before the links it carries in joint order.

Physics owns subtree inertia composition and the rigid-inertia admission in `src/internal/rigid-inertia/isRigidInertia.ts#isRigidInertia`; the inputs are the caller's rig data and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The walk visits only carried links and reads their masses; a subtree with an unusable mass is not joined further up.
- Animation separation: Reviewed and applied. The parallel-axis composition is evaluated at the supplied rest pose; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Carried links are treated as one rigid subtree for the requested axis; no moving carrier frame or attachment interval is re-simulated.
- Clearance pruning: Reviewed and inapplicable. No candidate pair exists.
- Continuous clearance: Reviewed and inapplicable. The rest pose does not move.
- Geometric refinement: Reviewed and inapplicable. No solver iteration runs; tensor admission uses a deterministic pivoted check.
- Approximation: Reviewed and applied to tensor admission. Principal moments are checked nonnegative and triangle-inequality bounded with an admission margin of 256 epsilons of the largest entry, covering rotations and sums of rod/plate singular tensors; a tensor beyond that margin is refused. Projection of an admitted tensor onto a null axis is clamped at zero.
- Total cost: Reviewed and applied. For J joints, L links and C carried links the walk reads the rig once, performs C-1 placements/joins and lists each fault once; fault trees are not copied at every subtree.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The single-root path indexes joints and links once, follows each reachable link once and sorts faults in joint order with no cross-root storage. Nothing survives the call, so edits and restores cannot reuse stale masses or findings; no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.beamHinge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`beamHinge` forwards the caller's beam, joints and links to `src/internal/beam-mechanics/prepareBeamHinges.ts#prepareBeamHinges` as a one-beam request and returns its sole hinge result. Stiffness comes from the beam, inertia from carried links and damping from both; a refused stiffness or unknown inertia is null and leaves damping unavailable. Findings arrive beside usable parts, and no branch names a subject.

Physics owns the spring/damping equivalent of a tapered elastic beam; inputs are the caller's rig and beam.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The damping law runs only for positive stiffness and inertia; an invalid damping ratio is still reported even otherwise; uncarried masses are not read.
- Animation separation: Reviewed and applied. Three closed-form laws produce the hinge; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One hinge represents one degree of freedom with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pair exists.
- Continuous clearance: Reviewed and inapplicable. The result describes the rest beam.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied as in `hingeStiffness` for tip deflection and `subtreeTurningInertia` for tensor admission; no additional fit is introduced.
- Total cost: Reviewed and applied. One-beam preparation indexes the rig once, computes one stiffness, joins each carried link below the first root and computes at most one damping value; `beamHinges` shares an index across many beams.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The one-beam path in `prepareBeamHinges` skips cross-root retention and passes the once-computed stiffness and inertia to damping. A changed mass, axis or ratio is read immediately on the next call, and no cache survives the call.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.beamHinges

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`beamHinges` forwards the caller's joints, links and beam list to `src/internal/beam-mechanics/prepareBeamHinges.ts#prepareBeamHinges`, returning one result per beam in declared order with its own findings. The rig is indexed once and beams share carried-mass admissions. Inputs are entirely the caller's and no branch names a subject.

Physics owns all elastic beam hinges of one rig; the operation produces hinge parameters, not an animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An empty beam list returns before indexing the rig; links no beam carries are not weighed.
- Animation separation: Reviewed and applied. The closed-form stiffness, inertia and damping laws serve every beam; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Beams share carried mass records but not equations, so there are B independent hinge results, each a group of one; no reaction couples two beams.
- Clearance pruning: Reviewed and inapplicable. No candidate pair exists.
- Continuous clearance: Reviewed and inapplicable. Results describe the rest rig.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. No value is interpolated or fitted; leaf-first composition accumulates bounded rounding, and shared child aggregates add no new rounding.
- Total cost: Reviewed and applied. B beams in a rig with J joints and L links share one index of J joints and L links, at most L placements and one mass admission per reached link across the batch, instead of B separate indexes/walks; each successful aggregate is reused for the same root and failed walks share individual findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/beam-mechanics/prepareCarriedMass.ts#prepareCarriedMass` indexes the rig once before the first beam. Subtree aggregates are shared only when each link has at most one parent and the walk found no cycle; in a general graph the first breadth-first path fixes each reachable link's frame, per-link admission depends only on that link, and failed walks share findings while reconstructing ordered fault trees. Each invocation owns its reader and mutates nothing global, so edits or undo cannot see a previous rig's state.

- satisfied: true
