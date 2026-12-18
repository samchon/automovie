# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.root

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.root

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.root #d39da57 Opened the method, the warpRoot dispatch of prepareHumanOperand.ts and prepareWarpRoot.ts. -->

Motion primitive for landing the whole motion on a target, in two forms. Given only the props, it returns `IAutoMovieMotionHumanPartWarpRoot`, type `warpRoot`, and calls nothing. Given an action's context, it forwards the phases and the rest of the props to the compiler's `packages/motions/src/internal/motion-compiler/path/prepareWarpRoot.ts#prepareWarpRoot`, which reads the beneath posture, the live target and the window, displaces the root and refits the held limbs. The method computes nothing.
