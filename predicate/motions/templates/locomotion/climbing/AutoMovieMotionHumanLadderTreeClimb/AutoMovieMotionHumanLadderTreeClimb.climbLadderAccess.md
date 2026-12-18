# packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess

## @evidence ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess #cc50337 Read the template, climbCourse and prepareBaseClimb. -->

Motion template. It declares a climb between the floor and an upper landing and returns the prepared action or its findings. It passes the ladder, the rung count and the landing as a ladder route to `packages/motions/src/internal/ladder-tree-climb/climbCourse.ts#climbCourse`, which states one fixed phase of the authored seconds around a `climb` operation. Holds, hand and foot order, and the move arrivals come from `packages/motions/src/internal/action-preparation/prepareBaseClimb.ts#prepareBaseClimb`, which places the course on the clock and refuses seconds shorter than it takes.
