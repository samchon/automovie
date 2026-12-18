# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionTraffic.ts#AutoMovieMotionTraffic.street

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionTraffic.ts#AutoMovieMotionTraffic.street

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionTraffic.ts#AutoMovieMotionTraffic.street #fec3496 Opened AutoMovieMotionTraffic.ts and prepareMovements.ts. -->

Motion primitive for traffic on a street. It returns an `IAutoMovieMotionMovementGroup` with `driven` spacing over the authored lanes, vehicles, signals and clock.

It calls nothing. Car following, stopping at lines and yielding are the Motion compiler's computations; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` sends this `driven` group to `packages/motions/src/internal/motion-compiler/movement/group/prepareDrivenGroup.ts#prepareDrivenGroup`.
