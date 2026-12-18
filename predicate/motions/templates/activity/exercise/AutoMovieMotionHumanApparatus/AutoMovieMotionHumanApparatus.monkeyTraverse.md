# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.monkeyTraverse

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.monkeyTraverse

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.monkeyTraverse #2575daf Read the method and apparatusMonkeyTraverse. -->

Motion template for crossing a level rope on hands and hooked feet. `packages/motions/src/internal/apparatus/apparatusMonkeyTraverse.ts#apparatusMonkeyTraverse` asks `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareRopeTraverse` for the clock and the climb operation of a `monkey` traverse, then composes exactly those with an empty policy through `AutoMovieMotionCompiler.human`. The contact order and body path belong to the compiler.
