# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwing

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwing

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwing #40ad887 Read the whole method. -->

Motion primitive declaring a length tied to a swing operation. Without a span it names the half period between `bottom1` and `bottom2`. It builds the reference only; the period from gravity and body mass is computed by `packages/motions/src/internal/motion-compiler/timing/timeHumanSwing.ts#timeHumanSwing`. The result is an `IAutoMovieMotionHumanOperationLength`.
