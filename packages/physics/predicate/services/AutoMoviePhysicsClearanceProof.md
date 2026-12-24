# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.prove

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function is given numbers of links, functions of a pose and shapes. The path runs through `proveClearance`, `proveOverTime` and `proveOverBox` in `src/internal/clearance`, through the bounds beside them and the readings that `AutoMoviePhysicsClearanceReading` uses too. They branch on the kind of a shape, on the number of parameters and on no id. The id of a solid stands only in a reason.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A signed distance changes by no more than the points of both parts travel. Over a span with the excesses `a` and `b` at its ends and the travel `L` it stays at `(a + b - L) / 2` or above, which is the margin test of `humanoid-path-planner/hpp-core@bc815168` (BSD-2-Clause, `src/continuous-validation/body-pair-collision.cc:70-128`). A span that this does not clear is halved. Over several parameters the centre of a box is read, and the travel from it to any place of the box is taken off. A box in which a distance that has to be 0 cannot be 0 is dropped by the same bound, and a box is halved for whatever its travel settles sooner. At the resolution `close` moves the centre to a pose that is admitted, and only such a pose is a breach.

- The travel of a part is summed from the part to the last link that carries both. The levers are read from the pose at both ends and not from the lengths of the links. This is a derivation of our own from the triangle inequality.
- With speeds and accelerations a second bound counts: a point leaves the straight line between its two places by at most `h² K / 8`, and the width of a gap along a fixed direction is on straight lines nowhere less than at the worse end. The acceleration `K` is summed the same way. It is a derivation of our own too.
- A sphere, a capsule or a cylinder that turns about its own axis covers the same points all the time. That turn is left out when the axes of all solids of the link lie on the line of the turn.
- The distances are those of `AutoMoviePhysicsClearanceReading.read`, each with a lower and an upper bound. The lower one proves and the upper one is a breach.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| slack, resolution, most | given by the caller | metres, seconds or radians, poses | every size |
| 1/8 of the slack, by which a prism stands out of a cylinder | keeps two of them below a quarter of the slack | 1 | every size |
| 1e-6 of the size of a loop, by which its ends may miss | the tolerance of a unit quaternion in the contracts | 1 | every size |
| 1e-9 of the radius of a part, within which an axis lies on a line | rounding of two rotations, with six digits to spare | 1 | every size |

At a limit nothing is called clear. When the poses are used up, everything still open is `undecided` with its spans. A motion without a bound at the finest width is `untested`. Where two readings are not known better than their bounds, halving ends at the resolution and the span is `undecided`.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsClearanceProof.test.ts` lets balls pass each other, turns a rod past a ball, flies a grain through a plate of 1 millimetre, drops balls and a tumbling box, slides an arm that has turned, bends a chain of two parts past the edge of a block, keeps a ball on an arm inside a box, and asks an arm with two joints and a slider that hangs on a crank over their whole ranges. It moves a ball along a slope that is given by heights, rests a block on a ridge, and turns a drum by 1000 radians in a second 2 centimetres from a wall. Expected values follow from the circle, the fall and the triangle, or from the plain geometry of the plane. A moving carrier and lengths a hundred times as large and as small change nothing.

A program outside the repository compared 562 random chains over time, of up to three and two links on a turning trunk, with 801 samples each, and 100 chains over the ranges of two or three joints with 1,500 samples each. Their solids were balls, rods, boxes, drums and closed surfaces. No proof was false, and no proven least distance lay above a sample. 41 of the first and 13 of the second were undecided, all with a surface of triangles. Earlier runs had found two false proofs of a flat solid that overlaps such a surface under a gap below 0. Both causes are repaired, and the test file holds the case.

The refusals of an unknown link, of a slack that is not above 0, of an empty range and of a first breach over several parameters are impossible requests. These cases are possible, and the answer may still be `undecided`:

- A solid lies in a surface of triangles, only edges of both cross there, and the gap admits a little more than this depth. Then the depth is known within bounds that need not meet.
- A ground leaves its triangles by more than the slack, and the solid is that near to it. Repair: state the graded rule with a smaller tolerance, or the heights in smaller cells.

A drawn skin that bends over several links is no solid of the request, so nothing is said about it.

The older cases of the test file passed in a plain Node process on 2026-12-24. This was written after that and has not run:

- A domain whose parts were all dropped only after a halving was called clear. It is `undecided` without a span now, and two cases hold it.
- Boxes are halved for the distances that have to be 0, and a pair is called clear only once an admitted pose is known. A case of the file failed without this in the run on commit `39082af6f5`.
- Grounds that are no plane, the greatest depth in a surface of triangles and the turn of a round solid about its own axis, with a case for each.

The comparison above is from before these changes too. Repair: run the file and the comparison again. The suite itself runs in CI.

- satisfied: false
