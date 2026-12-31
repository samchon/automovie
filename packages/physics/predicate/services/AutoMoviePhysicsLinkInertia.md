# src/services/AutoMoviePhysicsLinkInertia.ts#AutoMoviePhysicsLinkInertia.atRest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns what a room holds at rest. [contentsAtRest](../../src/internal/link-inertia/contentsAtRest.ts) reads `fill.share`, `fill.channels`, `fill.rows` and `rests` from the caller, finds the rows of that share and returns them as parts, each with its own centre and axes. A channel without a rest value counts as 0.

The share and its rows come from [readFill](../../src/internal/contents-weighing/readFill.ts) and [spanFill](../../src/internal/contents-weighing/spanFill.ts), which `ContentsWeighing.weigh` uses too, so what is put in at rest is what is later taken out. The parts stay in the frame of the room. `modelLinks` in Kinematics turns them into that of the carrying link and gives them to `combine`. No branch names a vessel.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

These answers follow from the source.

- Requested work: Reviewed and applied. Without rows nothing is returned. An end row or an exact knot returns alone and unscaled. Only a share strictly between two knots scales two rows.
- Physical response: Reviewed and inapplicable. Contents at rest are looked up and nothing moves.
- Coupling: Reviewed and inapplicable. Each room is read alone.
- Collision pruning: Reviewed and inapplicable. No pair is examined.
- Continuous clearance: Reviewed and inapplicable. The rest has no time.
- Contact and convergence: Reviewed and inapplicable. Nothing iterates.
- Approximation: Reviewed and applied. Between two rows the contents are defined as the mixture of both, so scaling mass and principal moments of each by its fraction is the law itself. Each fraction keeps its centre, and the parallel-axis shift in `combine` adds the rest exactly.
- Total cost: Reviewed and applied. The work is one pass over the channels, at most `floor(log2 n) + 1` comparisons over `n` rows, and two scaled parts at most. A linear scan takes up to `n` and exceeds that from four rows on. `locates fill rows by binary search, guards empty tables and restores after edits` in `src/internal/link-inertia/contentsAtRest.test.ts` limits the row reads at 64 and 128 rows and has not run on the shared helpers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct lookup fits, because the answer is two rows at most, which a few comparisons find. `modelLinks` asks once for each room, while the rig is made. The law of the fill has one implementation in Physics. There is no state or cache, so an undone edit gives the first parts again. The binary search case named above also compares an edit and its undo with fresh inputs. It has not run on this source.

- satisfied: true

# src/services/AutoMoviePhysicsLinkInertia.ts#AutoMoviePhysicsLinkInertia.combine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns the mass, centre and inertia of rigid parts that move as one link. [combineLinkMass](../../src/internal/link-inertia/combineLinkMass.ts) takes only `parts`. It divides their first moments by their mass and leaves the turned and shifted tensor to `AutoMovieGeometryPhysicalInertiaTensor.prepareCompute` in Geometry, the one owner of that sum.

Any number of parts is taken, also none and parts without matter, and no branch asks what a part is. In Kinematics `modelLinks`, `dressingRig` and `garmentRig` combine solid parts, rows of contents and forms with it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

These answers follow from the source.

- Requested work: Reviewed and applied. Without parts or with a total mass of 0 the result is zero, and Geometry is not called.
- Physical response: Reviewed and inapplicable. Properties at rest are added and nothing moves.
- Coupling: Reviewed and inapplicable. The parts are fixed to each other, so no reaction between them is unknown.
- Collision pruning: Reviewed and inapplicable. No pair is examined.
- Continuous clearance: Reviewed and inapplicable. The sum has no time.
- Contact and convergence: Reviewed and inapplicable. Nothing iterates.
- Approximation: Reviewed and applied. The parallel-axis theorem and the turn of a tensor are exact apart from rounding. The centre is now the quotient of moment and mass. A product with `1 / mass` overflowed for a total mass so small that its reciprocal is no number, although the quotient is one. A case with such a mass is missing.
- Total cost: Reviewed and applied. One pass over `n` parts adds four sums without an object for each part, and Geometry passes over them once more. The work is linear in `n`. A control that builds two vectors for each part allocates `2n` more objects at the same accuracy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct sum fits, because every part has to be read once to know the sum, and there is nothing to prepare for that. The result is stored with the rig, so it is not summed again for a pose. The tensor has one implementation, in Geometry. There is no state or cache, so an undone edit gives the first result again.

`restores combined mass and inertia after editing and undoing parts and skips empty work` in `src/services/AutoMoviePhysicsLinkInertia.test.ts` compares an edit and its undo with a fresh request. It has not run on this source.

- satisfied: true

# src/services/AutoMoviePhysicsLinkInertia.ts#AutoMoviePhysicsLinkInertia.isRigid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns the law that no principal moment of rigid matter is below 0 or above the sum of the two others. The answer comes from the stated `moments` and `products` alone. `products` are matrix entries with their own sign, as `IAutoMovieRigMass` states, so they pass unchanged to [isRigidInertia](../../src/internal/rigid-inertia/isRigidInertia.ts).

Beam mechanics and body parting use the same internal function, so Physics holds the law and its tolerance once. [checkRigMass](../../../kinematics/src/internal/staging-reading/checkRigMass.ts) in Kinematics takes the verdict and measures only the miss of a mass that fails. No branch names a subject. No case covers this member yet.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

These answers follow from the source.

- Requested work: Reviewed and applied. One factorization of a 3 x 3 matrix decides both halves of the law, and no principal moment is computed. A tensor of 0 returns at once.
- Physical response: Reviewed and inapplicable. A stated tensor is judged and nothing moves.
- Coupling: Reviewed and inapplicable. One tensor is judged by itself.
- Collision pruning: Reviewed and inapplicable. No shapes or pairs are read.
- Continuous clearance: Reviewed and inapplicable. The tensor belongs to one instant.
- Contact and convergence: Reviewed and inapplicable. Two eliminations end the calculation without rounds.
- Approximation: Reviewed and applied. The entries are divided by the largest one, so units do not change the answer, and an overflowed entry is refused. The admitted rounding of 256 ε covers the 224 ε derived in `isRigidInertia` for turning, shifting and eliminating. A true violation below it is admitted too. Cases just inside and outside of it are missing.
- Total cost: Reviewed and applied. The number of operations is fixed, with one reordering at most and no loop or array. A control that computes the principal moments needs an iteration or the roots of a cubic for the same decision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct calculation fits, because six numbers decide the answer in a fixed number of operations. The law is written once. There is no state or cache, so an undone edit gives the first answer again. A case for that edit is missing.

- satisfied: true
