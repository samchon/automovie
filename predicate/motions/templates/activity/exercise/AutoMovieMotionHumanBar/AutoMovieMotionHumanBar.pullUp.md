# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.pullUp

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.pullUp

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.pullUp #0371fbe Read the method, the overhead helper, barSet and BAR_POSES. -->

Motion template for pull-ups and chin-ups. It chooses the grip width and top posture from `BAR_POSES` and calls the local `overhead`, which states two grip contacts offset half the width each way along the bar. `packages/motions/src/internal/exercise-bar/barSet.ts#barSet` declares the mount, one `top` and `bottom` event per repetition and the drop as `AutoMovieMotionHumanBase.support` keys and foot contacts, composed by `performLayered`. Angles and seconds are provisional; the compiler computes the hanging body.
