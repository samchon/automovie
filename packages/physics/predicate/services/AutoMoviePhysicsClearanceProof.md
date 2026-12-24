# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.prove

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function is given numbers of links, functions of a pose and shapes. The path runs through `proveClearance`, `proveOverTime` and `proveOverBox` in `src/internal/clearance`, through the bounds beside them and the readings that `AutoMoviePhysicsClearanceReading` uses too. They branch on the kind of a shape, on the number of parameters and on no id. The id of a solid stands only in a reason.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A signed distance changes by no more than the points of both parts travel. Over a span with the excesses `a` and `b` at its ends and the travel `L` it stays at `(a + b - L) / 2` or above, which is the margin test of `humanoid-path-planner/hpp-core@bc815168` (BSD-2-Clause, `src/continuous-validation/body-pair-collision.cc:70-128`). A span that this does not clear is halved. Over several parameters the centre of a box is read, and the travel from it to any place of the box is taken off.

- The travel of a part is summed from the part to the last link that carries both. The levers are read from the pose at both ends and not from the lengths of the links. This is a derivation of our own from the triangle inequality.
- With speeds and accelerations a second bound counts: a point leaves the straight line between its two places by at most `h² K / 8`, and the width of a gap along a fixed direction is on straight lines nowhere less than at the worse end. The acceleration `K` is summed the same way. It is a derivation of our own too.
- The distances are those of `AutoMoviePhysicsClearanceReading.read`, each with a lower and an upper bound. The lower one proves and the upper one is a breach.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| slack, resolution, most | given by the caller | metres, seconds or radians, poses | every size |
| 1/8 of the slack, by which a prism stands out of a cylinder | keeps two of them below a quarter of the slack | 1 | every size |
| 1e-6 of the size of a loop, by which its ends may miss | the tolerance of a unit quaternion in the contracts | 1 | every size |

At a limit nothing is called clear. When the poses are used up, everything still open is `undecided` with its spans. A motion without a bound at the finest width is `untested`. Where two readings are not known better than their bounds, halving ends at the resolution and the span is `undecided`.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsClearanceProof.test.ts` lets balls pass each other, turns a rod past a ball, flies a grain through a plate of 1 millimetre, drops balls and a tumbling box, slides an arm that has turned, bends a chain of two parts past the edge of a block, keeps a ball on an arm inside a box, and asks an arm with two joints and a slider that hangs on a crank over their whole ranges. Expected values follow from the circle, the fall and the triangle, or from the plain geometry of the plane. A moving carrier and lengths a hundred times as large and as small change nothing.

A program outside the repository compared 562 random chains over time, of up to three and two links on a turning trunk, with 801 samples each, and 100 chains over the ranges of two or three joints with 1,500 samples each. Their solids were balls, rods, boxes, drums and closed surfaces. No proof was false, and no proven least distance lay above a sample. 41 of the first and 13 of the second were undecided, all with a surface of triangles. Earlier runs had found two false proofs of a flat solid that overlaps such a surface under a gap below 0. Both causes are repaired, and the test file holds the case.

The refusals of an unknown link, of a slack that is not above 0, of an empty range and of a first breach over several parameters are impossible requests. These cases are possible, and the answer is still `untested` or `undecided`:

- A ground with a grid of heights or a graded one is `untested`. Repair: read the triangles of its cells below the solid.
- A solid whose corners lie within a surface of triangles, with a gap that admits such a depth, is `undecided`. Repair: a lower bound of that depth from the solid drawn in by a small length.
- A round solid that spins about its own axis close to another one takes many poses, because its surface is counted as moving. Repair: leave out the turn of a solid about its own axis.

The cases of the test file passed in a plain Node process on 2026-12-24. The suite itself runs in CI.

- satisfied: false
