# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.hang

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.hang

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.hang #16d4680 Read the whole method. -->

Motion primitive. It declares hanging from holds stance by stance, as a `hang` part with the stances, instants and the shared-frame flag. Nothing is derived here; the motion compiler hangs the body's mass from the holds in `packages/motions/src/internal/base/baseHang.ts#baseHang`, from the `IAutoMovieMotionHumanPartHang`.
