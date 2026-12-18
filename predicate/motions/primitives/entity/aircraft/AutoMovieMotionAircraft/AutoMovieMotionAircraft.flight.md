# packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.flight

## @evidence ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.flight

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.flight #374829a Opened AutoMovieMotionAircraft.ts, declarePropeller.ts, climbPower.ts, PROPELLER_SPEEDS.ts, prepareEntityMovement.ts, prepareMovementCourse.ts and prepareMovementTravels.ts. -->

Motion primitive for fixed-wing take-off, flight and landing on authored legs. It returns an `IAutoMovieMotionMovementEntity` whose course is the authored legs tagged `flight`, with one rate travel when a propeller link is named.

It calls `packages/motions/src/internal/entity-movement/declarePropeller.ts#declarePropeller`, a declaration builder that picks a setting per leg: it calls `packages/motions/src/internal/entity-movement/climbPower.ts#climbPower`, which selects full, idle or cruise by the sign of the authored climb, and reads the aircraft's engine speeds in `packages/motions/src/internal/entity-movement/PROPELLER_SPEEDS.ts#PROPELLER_SPEEDS`.

The course positions, attitude and clock are computed by the Motion compiler: `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement` calls `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, and the propeller turns in `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`.
