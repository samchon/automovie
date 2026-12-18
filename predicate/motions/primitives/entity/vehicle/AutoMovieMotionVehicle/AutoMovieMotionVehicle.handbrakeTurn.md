# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.handbrakeTurn

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.handbrakeTurn

Motion primitive for a handbrake turn. It declares the authored slip with the handbrake on, keeping the authored chassis angle.

It calls `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive`, a declaration builder. The yaw through the turn is computed by the Motion compiler, whose `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no service for `vehicle` yet.
