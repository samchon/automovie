# src/services/AutoMoviePhysicsClearanceReading.ts#AutoMoviePhysicsClearanceReading.read

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function is given shapes by numbers of links and the places of the links. The path runs through `readClearances`, `readLinkDistance` and `readSolidDistance` in `src/internal/clearance` and the readings of single kinds of solids beside them. They branch on the kind of a shape and on no id. The id of a solid stands only in the reason of a refusal.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Two convex solids are read by `separateCores` of `geometry`: the nearest points of their difference by GJK and the shortest way out where they overlap, both with the source in that file. A surface of triangles is searched through its tree with the same function for each triangle. The distance of its volume is that of the points of the other solid, positive outside and negative by the way to the nearest wall inside. A point lies inside when a ray from it passes an odd number of triangles.

- For the hull of the corners of a solid that stays out of the surface this is exact, whatever its radius. A round solid may so lie as deep as its radius, and a ball at any depth.
- Where the hull itself cuts the surface, the depth of the deepest corner is given with `exact` false. It is there, and a place between the corners may be deeper.
- What is left inside a convex solid is the least over its sides at the corners of the inner one, which is exact for flat and for round sides.
- A flat ground is solid below its face and ends at walls below its boundary and the rims of its holes.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 1e-9, share of both sizes below which surfaces count as touching | rounding of two rotations, with six digits to spare | 1 | every size |
| 64, sides of the prism for a cylinder | its distance is short by at most 0.12 percent of the radius | 1 | every size |

A pair without a distance is refused by name: a link without a solid as `missing`, a ground that is no plane and an open surface around something as `unsupported`.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsClearanceReading.test.ts` reads balls, rods, boxes, drums, a box given as triangles and a slope with a hole, in straight and turned attitudes. Expected are the differences of radii and centres, the distance of a rod from a wall, and one value for a box and for its twelve triangles from both sides. Moving one solid along the direction adds to the distance one for one. Lengths a hundred times as large and as small give the same shares.

The refusals are impossible requests: a link without a solid is near nothing, and an open surface has no inside. Grounds with a grid of heights and graded grounds are no impossible request. They are refused because their reading is not written yet. The repair is to read the triangles of the cells below the solid with the difference of each cell from its true face as a bound.

All cases passed in a plain Node process on 2026-12-24. The suite itself runs in CI.

- satisfied: false
