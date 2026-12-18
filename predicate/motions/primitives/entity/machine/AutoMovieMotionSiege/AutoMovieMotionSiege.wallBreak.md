# packages/motions/src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.wallBreak

## @evidence ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.wallBreak

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.wallBreak #af5b596 Opened AutoMovieMotionSiege.ts, AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for a wall breaking where a projectile strikes it. It reads the wall, projectile and optional piece velocities and renames them into a fracture cued by the projectile's `landing`.

It calls `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall`, or `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSeparate` when velocities are authored. Both build a `rigid` declaration through the private `broken` and `level` helpers of that file.

Partitioning the wall and letting the pieces fall belong to the Motion compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `rigid` case yet, so no service computes it today.
