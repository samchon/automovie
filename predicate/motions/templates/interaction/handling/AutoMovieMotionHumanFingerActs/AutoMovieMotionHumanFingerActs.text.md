# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.text

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.text

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanFingerActs.ts#AutoMovieMotionHumanFingerActs.text #6d7c72d Read the template, fingerActsText and thumbKeys. -->

Motion template. `text` returns a prepared-action result from `packages/motions/src/internal/finger-acts/fingerActsText.ts#fingerActsText`, which turns the authored taps into fixed phases and thumb hand-sequences through `packages/motions/src/internal/finger-acts/thumbKeys.ts#thumbKeys`, optionally with a holding hand and a screen-frame wrist. Tap times are the author's; the finger poses are computed by the compiler.
