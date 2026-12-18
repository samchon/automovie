# packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.bound

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.bound

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.bound #9414111 Opened AutoMovieMotionProjectile.ts, SOLID_SPHERE_GYRATION.ts and prepareMovements.ts. -->

Motion primitive for a ball, stone or shot that bounces and rolls. It declares a `rigid` movement with an `upright` shape without a radius, or a `round` shape with the authored radius.

It calls nothing and reads the data `packages/motions/src/internal/cannon-ballistics/SOLID_SPHERE_GYRATION.ts#SOLID_SPHERE_GYRATION`, a uniform solid sphere's inertia ratio. Bouncing, friction and rolling belong to the compiler, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `rigid` movements today.
