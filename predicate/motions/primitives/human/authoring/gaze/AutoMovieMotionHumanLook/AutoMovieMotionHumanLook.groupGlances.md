# packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances #909fc2f Read the whole method with its literal gaze values, and searched packages for the gazeAlternation discriminant. -->

Motion primitive for gaze in a group. It returns one `IAutoMovieMotionGazeAlternation`: a span per turn with its times and anchor, holding dwell targets chosen by whether the subject speaks. Mean dwell lengths and the shares of looking away are the measured values cited in the JSDoc, written as literals; nothing is called and no body or scene is read.

Drawing dwell times from these means and turning eyes and head would be the compiler's work, but no compiler operation consumes `gazeAlternation` yet.
