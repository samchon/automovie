# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive #0ebd33d Opened AutoMovieMotionVehicle.ts and prepareMovements.ts. -->

Motion primitive for driving, wheeling, riding or rowing a vehicle along a trajectory. It returns an `IAutoMovieMotionMovementVehicle` with the entity, its kinematic sheet and a `trajectory` guide holding the remaining authored fields.

It calls no function. Wheel spin, crank angle, hull strokes and chassis pose are compiler results; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `vehicle` case yet.
