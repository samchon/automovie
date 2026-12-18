# packages/motions/src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.autorotate

## @evidence ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.autorotate

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionRotorcraft.ts#AutoMovieMotionRotorcraft.autorotate #6b0fb24 Opened AutoMovieMotionRotorcraft.ts, prepareEntityMovement.ts, prepareMovementCourse.ts and prepareMovementTravels.ts. -->

Motion primitive for an unpowered helicopter descent through entry, flare, cushion and touchdown. It returns an `IAutoMovieMotionMovementEntity`: a `states` course that copies each cue's time, position, velocity and pitch under the authored heading, and a `rate` travel that copies each cue's rotor speed, with the authored spin direction naming the sign of the +Y axis.

It calls no function beyond array mapping of the authored cues. The path between cues is computed by `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse` and the blade angle by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
