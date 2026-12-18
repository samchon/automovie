# packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadder

## @evidence ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadder

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadder #20d8e02 Read the template and climbCourse. -->

Motion template. It declares climbing a fixed ladder by a number of rungs with chosen grips, returning the prepared action or its findings. The template only builds the ladder route and hands it to `packages/motions/src/internal/ladder-tree-climb/climbCourse.ts#climbCourse`; seconds are the author's, and `packages/motions/src/internal/action-preparation/prepareBaseClimb.ts#prepareBaseClimb` builds the course over the rungs and names each move's arrival.
