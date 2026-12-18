# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.imprint

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.imprint

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.imprint #cb095ed Opened AutoMovieMotionVehicle.ts and prepareMovements.ts. -->

Motion primitive for tyre tracks pressed into a road. It returns an `IAutoMovieMotionMovementSurface` with an `imprint` displacement naming the source drive and the loaded wheel sections.

It calls nothing and samples no wheel. Track geometry from the drive is the compiler's, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `surface` case yet.
