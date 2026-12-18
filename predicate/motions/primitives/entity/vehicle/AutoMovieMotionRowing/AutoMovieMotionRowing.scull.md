# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.scull

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.scull

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRowing.ts#AutoMovieMotionRowing.scull #fd2053d Opened AutoMovieMotionRowing.ts, ROWING_SCULLS.ts and prepareMovements.ts. -->

Motion primitive for a crew sculling a racing shell together. It lays the authored slide and timing over the single-sculls data and declares the rowed trajectory.

It reads `packages/motions/src/internal/entity-movement/ROWING_SCULLS.ts#ROWING_SCULLS`, the measured single-sculls stroke, and calls the file's private `row` builder. The crew's catches, seat travel and blade feathering are solved by the compiler, whose `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not serve `vehicle` yet.
