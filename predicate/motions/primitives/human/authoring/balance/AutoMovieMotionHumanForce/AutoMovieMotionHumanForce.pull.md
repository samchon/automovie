# packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.pull

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.pull

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.pull #7c8717b Read the function and the prepareHumanOperand cases. -->

Motion primitive. It returns an `exertForce` part for pulling a partner through grips, keeping the required force, the grips, the direction and the window exactly as given. It computes nothing. The compiler is to apply the force and lean the puller into the reaction, but `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` has no case for `exertForce` yet, so the composition refuses it.
