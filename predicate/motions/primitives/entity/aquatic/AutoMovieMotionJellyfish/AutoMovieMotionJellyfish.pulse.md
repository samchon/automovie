# packages/motions/src/primitives/entity/aquatic/AutoMovieMotionJellyfish.ts#AutoMovieMotionJellyfish.pulse

## @evidence ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionJellyfish.ts#AutoMovieMotionJellyfish.pulse

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionJellyfish.ts#AutoMovieMotionJellyfish.pulse #1b19093 Opened AutoMovieMotionJellyfish.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for a jellyfish swimming by bell pulses. It returns an `IAutoMovieMotionMovementEntity` with a `jet` course of the authored bell dimensions, pulse timing and straight course.

It calls nothing. Thrust, drag and travel of each pulse and its cues are computed by `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, which `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement` calls.
