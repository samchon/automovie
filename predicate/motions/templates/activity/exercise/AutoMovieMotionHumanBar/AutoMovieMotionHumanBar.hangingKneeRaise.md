# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.hangingKneeRaise

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.hangingKneeRaise

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.hangingKneeRaise #32d065f Read the method, the knees and overhead helpers and barSet. -->

Motion template for knee raises under an overhead bar. It builds a repetition with the local `knees` helper (events `raised` and `lowered`, one second each way, from the `hang` to the `hangKnees` posture) and passes it to `overhead` with a 0.6 m grip. `barSet` turns it into support keys composed by `performLayered`, and the compiler solves the body under the grips.
