# packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.enter

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.enter

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.enter #4c79cb2 Read the function and prepareWarpRoot. -->

Motion primitive. It declares the thrower's entry as a `warpRoot` part that carries the body until its `fulcrum` site meets the partner's `on` site between the given instants. It only names the two sites. The displacement, its growth over the window and the held limbs are computed by `packages/motions/src/internal/motion-compiler/path/prepareWarpRoot.ts#prepareWarpRoot`.
