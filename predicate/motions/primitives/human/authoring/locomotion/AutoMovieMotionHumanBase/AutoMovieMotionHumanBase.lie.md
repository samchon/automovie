# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lie

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lie

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lie #a89663b Read the whole method. -->

Motion primitive. It returns a fixed `lie` part that says the body remains lying on whatever side it entered. There is no parameter, no call and no computed value. The `IAutoMovieMotionHumanPartLie` goes to `packages/motions/src/internal/motion-compiler/composition/compileMotionFoundation.ts#compileMotionFoundation`, which selects `packages/motions/src/internal/base/baseLie.ts#baseLie`; that service admits only a lying entry and holds its posture.
