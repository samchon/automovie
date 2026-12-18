# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.plank

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.plank

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.plank #c9b7a15 Read the method, the planned helper and matStances.still. -->

Motion template for a straight-arm plank. `matStances.still` restates the front-support rest as one stance lasting the authored hold, ending at `held`. The local `planned` wraps it between the way in and, unless the body stays, the way out to standing, and returns `AutoMovieMotionHumanTerrain.support`. Posture and contacts are stored data solved by the compiler.
