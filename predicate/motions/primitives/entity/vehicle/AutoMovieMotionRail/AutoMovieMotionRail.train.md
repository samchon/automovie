# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.train

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.train

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.train #e6f4e89 Opened AutoMovieMotionRail.ts and prepareMovements.ts. -->

Motion primitive for a railway consist or coaster. It returns a group movement with `coupled` spacing: the authored path and run as the course, the cars head to tail as members.

It calls nothing. Each car's arc distance, pose and the `depart` and `arrive` cues are computed by the Motion compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` sends this `coupled` group to `packages/motions/src/internal/motion-compiler/movement/group/prepareCoupledGroup.ts#prepareCoupledGroup`.
