# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.tiptoe

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.tiptoe

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.tiptoe #8a616e1 Read the method, declareWalk and HUMAN_GAIT_SNEAK. -->

Motion template. It declares a walk on the forefeet: the route parameters with the step, Froude number and arm values of the stored `HUMAN_GAIT_SNEAK` row and a fixed heel rise of 14.7 degrees. It calls `packages/motions/src/internal/locomotion/declareWalk.ts#declareWalk` to state the travel and `performTravel` to compose it. The only value of its own is the heel angle; the compiler computes the steps.
