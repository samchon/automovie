# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.twitch

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.twitch

Motion primitive for skin twitching under a touch. It stands through the authored duration and declares one twitch at the touch, with the study's mean offset and rise when none is given.

It calls nothing; the two means are literal midpoints of cited ranges, not values from a body. Deforming the skin is the compiler's, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `leggedPose` case yet.
