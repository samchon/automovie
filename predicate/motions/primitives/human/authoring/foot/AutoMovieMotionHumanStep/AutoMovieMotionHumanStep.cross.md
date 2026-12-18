# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.cross

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.cross

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.cross #a0462a0 Read the method and AutoMovieMotionHumanBase.footwork. -->

Motion primitive. It declares a curtsy step with the weight on the other foot from `leave` and one kept footfall. The footfall's target is proportional: the other sole site, `x` set to the caller's `by` metres with the sign of the stepping side, and `z` one foot length behind. It calls `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.footwork`, which wraps the props as a `footwork` part. The opposite side and the sign are choices on the inputs alone; the body's foot length and pose are resolved by the motion compiler in `packages/motions/src/internal/base/baseFootwork.ts#baseFootwork`; the return type is `IAutoMovieMotionHumanPartFootwork`.
