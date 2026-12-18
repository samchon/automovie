# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.skid

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.skid

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.skid #9ce45c3 Opened AutoMovieMotionVehicle.ts and prepareMovements.ts. -->

Motion primitive for a straight locked-wheel skid. It declares a slip with zero chassis angle and the handbrake on, which is what distinguishes a skid from a drift.

Its one call, `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive`, returns the vehicle declaration. Braking distance and wheel motion are the compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `vehicle` movements today.
