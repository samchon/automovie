# packages/motions/src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.flight

## @evidence ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.flight

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.flight #fa1663b Opened AutoMovieMotionRotorcraft.ts, prepareEntityMovement.ts, prepareMovementCourse.ts and prepareMovementTravels.ts. -->

Motion primitive for a quadrotor hovering or flying waypoints. It returns an `IAutoMovieMotionMovementEntity` with a `states` course of the authored waypoints, a uniform pull, the authored tilt limit, and a `rotors` travel binding each rotor to its link.

It calls no function. Positions, tilt and blade angles are computed by the Motion compiler from these goals: the course in `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse` and the rotors in `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, joined by `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
