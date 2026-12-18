# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drift

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drift

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drift #2ab1d51 Opened AutoMovieMotionVehicle.ts and prepareMovements.ts. -->

Motion primitive for a countersteered slide with rolling rear wheels. It adds one slip to the drive: the authored stations, angle and tyre data with the handbrake released.

It calls `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive`, which builds the vehicle declaration. Steering angles and the slide are computed by the Motion compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `vehicle` case yet.
