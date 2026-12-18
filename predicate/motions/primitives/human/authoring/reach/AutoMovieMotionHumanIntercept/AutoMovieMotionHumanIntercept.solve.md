# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.solve

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.solve

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.solve #583e51d Read the function and timeHumanOperation. -->

Motion primitive. It returns an operation length, `{ type: "operation", operation, end: "caught" }`, so a phase can end when the hands meet the prop. It solves nothing despite its name. `packages/motions/src/internal/motion-compiler/timing/timeHumanOperation.ts#timeHumanOperation` has no `intercept` case, so a phase with this length cannot be timed yet.
