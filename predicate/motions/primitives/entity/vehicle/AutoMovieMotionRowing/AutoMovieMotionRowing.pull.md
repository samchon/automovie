# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.pull

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.pull

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.pull #8b75e05 Opened AutoMovieMotionRowing.ts, ROWING_FIXED_SEAT.ts and prepareMovements.ts. -->

Motion primitive for rowing from a fixed thwart. It merges the authored stroke differences over the usual fixed-seat stroke and declares a rowed trajectory guide.

It reads the stroke data `packages/motions/src/internal/entity-movement/ROWING_FIXED_SEAT.ts#ROWING_FIXED_SEAT` and calls its private `row`, which builds the `IAutoMovieMotionMovementVehicle`. Oar angles, catches and hull motion are the compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `vehicle` case yet.
