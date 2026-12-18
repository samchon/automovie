# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tie #af12e6b Opened AutoMovieMotionEquine.ts and prepareMovements.ts. -->

Motion primitive for tying a halter hitch. It declares a `hitch` movement whose passes follow the knot's order, one equal authored or cited pass after another from the start.

It calls only array mapping; pass seconds are the act's timing. Routing the rope through the ring and strands is the compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `hitch` case yet.
