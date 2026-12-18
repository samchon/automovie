# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.idle

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.idle

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.idle #fbe4bb6 Opened AutoMovieMotionEquine.ts, EQUINE_HABITS.ts, EQUINE_STANDING_CHAIN.ts and prepareMovements.ts. -->

Motion primitive for standing idle. It declares a `recurring` movement: each authored habit with its observed frequency, and, when the hooves' forms are given, the standing-stepping-shifting chain.

It reads `packages/motions/src/internal/equine-posture/EQUINE_HABITS.ts#EQUINE_HABITS` and `packages/motions/src/internal/equine-posture/EQUINE_STANDING_CHAIN.ts#EQUINE_STANDING_CHAIN` and calls only array mapping. It schedules no instance. Drawing occurrences from the frequencies is compiler work; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not serve `recurring` yet.
