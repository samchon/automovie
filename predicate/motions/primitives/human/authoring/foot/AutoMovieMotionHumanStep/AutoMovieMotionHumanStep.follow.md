# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.follow

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.follow

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.follow #b3ed038 Read the method and locomote. -->

Motion primitive. It declares walking in step with a partner, naming the partner and anchor as an entrainment on a `walk` locomotion between the caller's instants. It calls `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.locomote`, which builds the `stepLocomote` record. No partner position or step time is read here; the motion compiler entrains the walk: the `IAutoMovieMotionHumanPartStepLocomote` returned is solved by `packages/motions/src/internal/step/stepLocomote.ts#stepLocomote`.
