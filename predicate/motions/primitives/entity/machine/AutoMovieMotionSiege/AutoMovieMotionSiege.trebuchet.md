# packages/motions/src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.trebuchet

## @evidence ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.trebuchet

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionSiege.ts#AutoMovieMotionSiege.trebuchet #c6f4006 Opened AutoMovieMotionSiege.ts, AutoMovieMotionProjectile.ts, SOLID_SPHERE_GYRATION.ts, prepareEntityMovement.ts, prepareMovementTravels.ts and prepareMovements.ts. -->

Motion primitive for winding a trebuchet, releasing its beam and throwing the stone. It declares the engine as an entity movement: a winding track down to the authored cocked angle (written as its negative), the pin's track, and a `lever` travel carrying the authored lengths, masses and angles. It declares the stone as a projectile launched from the pouch site at `launch`, optionally through the authored aim, against the wall plane and the floor.

It calls its private `track`, which builds one minimum-jerk track declaration, and `packages/motions/src/primitives/entity/prop/AutoMovieMotionProjectile.ts#AutoMovieMotionProjectile.bound`, a declaration builder that reads `packages/motions/src/internal/cannon-ballistics/SOLID_SPHERE_GYRATION.ts#SOLID_SPHERE_GYRATION` when a stone radius is given.

The beam's swing and release are computed by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`. The stone's `rigid` flight is the compiler's too, but `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no rigid case yet.
