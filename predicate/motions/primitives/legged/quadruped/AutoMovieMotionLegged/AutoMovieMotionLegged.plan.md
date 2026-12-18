# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.plan

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.plan

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.plan #b20b504 Opened AutoMovieMotionLegged.ts and prepareMovements.ts. -->

Motion primitive declaring footfalls along a trajectory. It tags the authored gait table, trajectory and cues as an `IAutoMovieMotionMovementLegged`.

It calls nothing; despite its name it plans no footfall. Choosing gaits by speed, leads and every touchdown are the compiler's. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands this movement to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which runs the footfall plan.
