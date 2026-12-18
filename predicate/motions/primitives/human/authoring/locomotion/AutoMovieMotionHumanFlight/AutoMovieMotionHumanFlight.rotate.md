# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.rotate

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.rotate

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.rotate #ba066b0 Read the Flight primitive file, declareVelocityRotate, declareRotate, FLIGHT_SHAPES and prepareFlight in full. -->

Motion primitive. A turning flight is declared through the local `declareRotate`, which yields a `flight` operation and replaces a named shape by its entry in `packages/motions/src/internal/aerial/FLIGHT_SHAPES.ts#FLIGHT_SHAPES`, a table of angles; `straight` leaves the shape out. The context form sends that same declaration, with the clock, to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/prepareFlight.ts#prepareFlight` under `rotate` and returns its `IAutoMovieResult`. Props stated by `velocity` first pass through the local `declareVelocityRotate`, which gathers `somersaults`, `twists` and `axis` into `turns` and renames the velocity to `launch`. The compiler decides what it can fly; neither form derives a trajectory or a pose here.
