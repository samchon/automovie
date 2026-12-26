# src/services/AutoMoviePhysicsClearance.ts#AutoMoviePhysicsClearance.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`prepareClearanceQuery.ts` takes the selected link geometry and ordered pairs from the caller. Each call supplies the poses and optional distance beyond each gap.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`prepareClearanceReader.ts` prepares the same bounding balls, mesh hierarchies and convex cores used by `readClearances.ts`. Ball and surface distances scale with the length unit. The pair and link indices are dimensionless.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

`prepareClearanceQuery.ts` copies pair values and snapshots selected geometry. Each reader owns its workspace. `prepareClearanceReader.ts` resets the ball witness before each pair and returns copies of the result vectors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`readClearances.ts` retains the ordered findings and null entries of the single-pose operation. Pair geometry faults are prepared once and indexed by the original pair. Results and finding paths follow the requested order. The reader prunes at the stated gap plus the requested distance and reports exhausted refinement with its remaining uncertainty.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`searchSurfaces.test.ts` compares repeated reads with fresh results at two scales after changing the source pairs and geometry, interleaving a short pose and an invalid link. It also compares empty, reordered and duplicate selections with independent one-pose reads, including unsupported solids and an absent pair. `AutoMoviePhysicsClearanceReading.test.ts` exercises the shared reader on primitive solids, meshes and terrains.

- satisfied: true
