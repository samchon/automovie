# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanWater.ts#AutoMovieMotionHumanWater.immersed

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanWater.ts#AutoMovieMotionHumanWater.immersed

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanWater.ts#AutoMovieMotionHumanWater.immersed #57378cc Read the function and the operand dispatch in full. -->

This Motion primitive declares floating, gliding, stroking or stopping in water, a motion no rigid contact supports. It returns an `IAutoMovieMotionHumanPartImmersed` of type `immersed` with its props and computes nothing.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` has no `immersed` case, so a performance that states it is currently refused as unserved; the water laws that would carry it out are not connected to this operand.
