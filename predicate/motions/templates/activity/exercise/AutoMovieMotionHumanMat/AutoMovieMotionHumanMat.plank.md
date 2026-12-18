# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.plank

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.plank

Motion template for a straight-arm plank. `matStances.still` restates the front-support rest as one stance lasting the authored hold, ending at `held`. The local `planned` wraps it between the way in and, unless the body stays, the way out to standing, and returns `AutoMovieMotionHumanTerrain.support`. Posture and contacts are stored data solved by the compiler.
