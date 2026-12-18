# packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.stick

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.stick

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.stick #4180322 Opened AutoMovieMotionProjectile.ts and prepareMovements.ts. -->

Motion primitive for a shaft that stays in what it hits. It declares a `rigid` movement with the authored launch, a shaft shape of authored length and embed depth, the authored targets and, when a floor is given, a level ground plane named `ground`.

It calls nothing. The point-first path, the first strike and the `impact` cue are the Motion compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `rigid` case yet, so nothing computes them today.
