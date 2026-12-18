# packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.along

## @evidence ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.along

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.along #4429e9e Opened AutoMovieMotionAircraft.ts, declarePropeller.ts, PROPELLER_SPEEDS.ts, prepareEntityMovement.ts, prepareMovementCourse.ts and prepareMovementTravels.ts. -->

Motion primitive for a banked pass along a timed trajectory. It returns an `IAutoMovieMotionMovementEntity` with the authored trajectory tagged `trajectory` and, when a propeller link is named, one rate travel.

Its only call is `packages/motions/src/internal/entity-movement/declarePropeller.ts#declarePropeller` without a course, which declares the cruise speed of `packages/motions/src/internal/entity-movement/PROPELLER_SPEEDS.ts#PROPELLER_SPEEDS` from the start.

The bank and path are evaluated by `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse` and the spin by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, both reached from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
