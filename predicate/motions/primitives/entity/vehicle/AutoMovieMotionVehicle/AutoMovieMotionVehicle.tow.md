# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.tow

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.tow

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.tow #81a9ffb Opened AutoMovieMotionVehicle.ts and prepareMovements.ts. -->

Motion primitive for a trailer, cart or limber drawn behind another entity. It returns a vehicle movement whose `leader` guide names the drawing movement and its coupling site.

It calls no function. The trailer's no-slip path is solved by the Motion compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not serve `vehicle` movements yet.
