# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.climb

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.climb

Motion primitive. It declares climbing a flight of stairs from the act's start, returned as a `stepClimb` part with the flight, pattern, lead foot, prop, rail and arrival given by the caller. It calls nothing and measures no tread. The motion compiler reads the flight and places every foot in `packages/motions/src/internal/stair-contact/prepareStairClimb.ts#prepareStairClimb`, from the returned `IAutoMovieMotionHumanPartStepClimb`.
