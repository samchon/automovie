# packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionCrab.ts#AutoMovieMotionCrab.alternatingTetrapod

## @evidence ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionCrab.ts#AutoMovieMotionCrab.alternatingTetrapod

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionCrab.ts#AutoMovieMotionCrab.alternatingTetrapod #188174e Opened AutoMovieMotionCrab.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a crab's two alternating groups of four. It fixes the pair lag and left-right opposition at half a stride.

It calls `packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionCrab.ts#AutoMovieMotionCrab.metachronal`, which declares the stride travel. Each footfall is computed by the compiler, `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
