# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.lunge

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.lunge

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.lunge #9f80259 Read the whole method. -->

Motion primitive. It declares a lunge onto a leading foot and any step back, returned as a `stepLunge` part that carries the foot, travel in metres and instants unchanged. It calls no function. Where the lead foot lands and how the trunk and knees follow are the motion compiler's work. The return type is `IAutoMovieMotionHumanPartStepLunge`; `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` has no `stepLunge` service yet and refuses it, so the lunge waits for that service.
