# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.pushUp

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.pushUp

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.pushUp #6d6bba7 Read the method, its set and planned helpers, MAT_ROWS, MAT_PUSH_UP_ROWS, matStances and AutoMovieMotionHumanTerrain.support. -->

Motion template for push-up sets. It maps the variant through `MAT_PUSH_UP_ROWS` to a row of `MAT_ROWS` and calls the local `set`, which builds the opening, the numbered cycle and the rest with `matStances.once`, `matStances.repeat` and `matStances.rest`. `planned` adds `matStances.enter` and, unless the body stays, `matStances.leave`, then returns `packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.support`. The compiler solves each stance from its contacts.
