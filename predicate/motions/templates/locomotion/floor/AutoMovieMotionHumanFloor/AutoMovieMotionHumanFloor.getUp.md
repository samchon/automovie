# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.getUp

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.getUp

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.getUp #ae2d66c Read the template, floorGetUp, RISE_ROUTES, riseStage and baseSupport. -->

Motion template. It declares rising from the floor to standing through ordered stances, and returns the prepared action or its findings. `packages/motions/src/internal/floor/floorGetUp.ts#floorGetUp` chooses the stances from `packages/motions/src/internal/floor/RISE_ROUTES.ts#RISE_ROUTES` by what the body rises from, whose stages `packages/motions/src/internal/floor/riseStage.ts#riseStage` states as provisional ranged seconds, and declares them with `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.getUp` as a `support` part. The compiler settles the seconds in `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength` and places the supports in `packages/motions/src/internal/base/baseSupport.ts#baseSupport`.
