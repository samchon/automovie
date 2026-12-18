# packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbTree

## @evidence ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbTree

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbTree #8d5443e Read the template, climbCourse and prepareBaseClimb. -->

Motion template. It declares climbing a tree to a branch or back to the ground, with the tree, the destination and the authored seconds, and returns the prepared action or its findings. It states a branch route through `packages/motions/src/internal/ladder-tree-climb/climbCourse.ts#climbCourse`. The route across the branches is found by `packages/motions/src/internal/action-preparation/prepareBaseClimb.ts#prepareBaseClimb`, not by the template.
