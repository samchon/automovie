# packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.along

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.along

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.along #fbcf56b Read the function and traceAlong in full, and the compiler's dispatch of traceAlong. -->

Motion primitive. `along` puts the effector, path, frame, contact, pace or times, elbow rule and instants into a `traceAlong` operation. When a context is given it returns what `packages/motions/src/internal/trace/traceAlong.ts#traceAlong` returns for the same props. The motion compiler dispatches `traceAlong` operations to that very function, so hand or tool placement, path timing, contact windows and refusals are its work; nothing is added here.
