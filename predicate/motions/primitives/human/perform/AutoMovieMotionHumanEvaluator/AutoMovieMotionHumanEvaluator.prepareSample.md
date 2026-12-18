# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanEvaluator.ts#AutoMovieMotionHumanEvaluator.prepareSample

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanEvaluator.ts#AutoMovieMotionHumanEvaluator.prepareSample

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanEvaluator.ts#AutoMovieMotionHumanEvaluator.prepareSample #5ede2dd Opened the method and evaluatorPrepareSample.ts. -->

Playback reader returning the posture together with its still-open goals. It forwards body, prepared motion and the `still` flag to `packages/motions/src/internal/evaluator/evaluatorPrepareSample.ts#evaluatorPrepareSample`, which calls `prepareEvaluation` on the compiled tracks.

The motion and all its seeds come from the compiler's preparation; this function adds no law and computes no value of its own.
