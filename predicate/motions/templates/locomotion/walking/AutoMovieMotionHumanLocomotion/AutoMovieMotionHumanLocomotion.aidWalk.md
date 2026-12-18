# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.aidWalk

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.aidWalk

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.aidWalk #e6835b7 Read the method, performAidWalk, declareAidStation and AID_STEP_SHARES. -->

Motion template. It composes walking with a cane, crutch or walker: a `support` base listing each foot's and the aid tip's plants at every station, with grips as parts. It calls `packages/motions/src/internal/mobility-aids/performAidWalk.ts#performAidWalk`, which calls `declareAidStation` for each station's phases, `AutoMovieMotionHumanBase.support`, `AutoMovieMotionHumanGrip.on` and `floorPoint`. Station targets are written as offsets and turns for the compiler to resolve, and phase lengths as shares of the author's durations.
