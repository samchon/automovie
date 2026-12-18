# packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.length

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.length

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.length #a9313eb Read the function and timeHumanTrace in full. -->

Motion primitive. Given an operation, `length` declares a phase length of type `operation`, leaving its timing to the compiler. Given a context, it asks the compiler's `packages/motions/src/internal/motion-compiler/timing/timeHumanTrace.ts#timeHumanTrace`, which `timeHumanOperation` uses for `traceAlong`, and returns that service's `seconds` or its refusal. Pace settling, path layout and the hand's least time are computed there.
