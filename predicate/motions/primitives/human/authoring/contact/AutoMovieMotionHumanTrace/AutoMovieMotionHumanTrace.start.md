# packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.start

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.start

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.start #1fe182a Read the function, traceStart, readHumanRepeatStart and humanTracePathLayout in full. -->

Motion primitive. `start` forwards to `packages/motions/src/internal/trace/traceStart.ts#traceStart`, which also serves a repeated stroke's start through `packages/motions/src/internal/repeat-placement/readHumanRepeatStart.ts#readHumanRepeatStart`. There `packages/motions/src/internal/trace-timing/humanTracePathLayout.ts#humanTracePathLayout`, the path layout the motion compiler also times traces from, lays the path, and the first laid point is returned as an offset frame target of the caller's frame with `AutoMovieCoreQuaternion.identity`. The primitive itself reads and computes nothing.
