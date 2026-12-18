# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.over

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.over

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.over #311fabc Read the whole method. -->

Motion primitive. It declares a stride over an obstacle: an `IAutoMovieMotionHumanPartStepOver` tagged `stepOver` holding the obstacle, the four swing instants, the lead foot and any landing surface as given. It calls nothing. The motion compiler sets the foot arcs and clearances from the obstacle and the body in `packages/motions/src/internal/prepared-tracks/prepare-step-over/prepare.ts#prepare`, which the operand dispatch `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` selects for `stepOver`.
