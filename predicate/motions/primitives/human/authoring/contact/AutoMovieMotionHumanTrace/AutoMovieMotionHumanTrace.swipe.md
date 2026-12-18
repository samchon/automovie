# packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.swipe

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.swipe

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.swipe #6aafd1a Read the function, traceSwipe and prepareHumanTraceSwipe in full. -->

Motion primitive. `swipe` declares a `traceSwipe` operation over a screen. The context form calls `packages/motions/src/internal/trace/traceSwipe.ts#traceSwipe`, the handler `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` dispatches that operation to, which reads the named instants from the clock and calls `packages/motions/src/internal/trace-placement/prepareHumanTraceSwipe.ts#prepareHumanTraceSwipe`. The rate limits, screen, finger posture and arm and contact tracks are computed inside those compiler services, not in the primitive.
