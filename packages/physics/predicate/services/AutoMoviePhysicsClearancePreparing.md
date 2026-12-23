# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.prepare

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function is given solids with numbers. The path runs through `prepareClearance`, `encloseCylinder`, `surfaceFault`, `placeSurfaceCorners`, `buildSurfaceTree`, `encloseLink` and `clearanceFinding` in `src/internal/clearance`, and through the convex forms of `AutoMovieGeometrySeparationOperations`. None of them branches on an id. The id of a solid stands only in the reason of a refusal.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The ball of a link has its centre in the middle of the box around all corners, and its radius reaches the furthest one. It is a ball that holds them and not the least one. The tree over triangles halves their list at the median along the longest side of each box, with the selection of `partitionMeshOrdinals`. A cylinder becomes a prism whose sides touch it from outside, so its edges stand out by `radius * (1 / cos(pi / sides) - 1)`. A surface that states a volume is closed when each edge is run through as often one way as the other. These are derivations of our own from the definitions.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 64, sides of a prism | the edges stand out by 0.12 percent of the radius | 1 | every size, because it is a ratio. A proof that needs less asks for more sides |
| 4, triangles of a leaf | speed alone. The answer does not depend on it | 1 | every surface |

The function has no search with a limit. A carrier behind its load is refused as `reference`, and triangles that are no surface as `range`, all of them at once.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsClearancePreparing.test.ts` encloses a slab of 4 metres, two balls on one link, a triangle and a drum, and compares the balls with the corners. It closes a tetrahedron, with shared corners and with corners of its own for each triangle. The refused inputs are impossible: a carrier that is not known when its load is placed, a volume with an open side or with one side wound the other way, and lists that make no triangle. All cases passed in a plain Node process on 2026-12-24. The suite itself runs in CI.

- satisfied: true
