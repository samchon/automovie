# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.effector

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.effector

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.effector #9bcb457 Opened the method, the warpEffector dispatch of prepareHumanOperand.ts and prepareWarpEffector.ts. -->

Motion primitive for where one hand or foot's path lands, in two forms. Given only the props, it returns `IAutoMovieMotionHumanPartWarpEffector`, type `warpEffector`, and calls nothing. Given an action's context, it takes the phases from the props and forwards the rest to the compiler's `packages/motions/src/internal/motion-compiler/path/prepareWarpEffector.ts#prepareWarpEffector`, which refuses effectors that are not a hand or foot, warps the point path, fits limb keys until the error meets the film tolerance and reports an unreachable span. The method computes nothing.
