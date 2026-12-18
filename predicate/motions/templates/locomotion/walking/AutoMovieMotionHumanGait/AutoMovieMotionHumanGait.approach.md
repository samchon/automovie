# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.approach

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.approach

Motion template. It composes walking up to a person, prop or point and stopping short. It calls `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.approach` to declare the travel and `performTravel` with `walkCuts`. Where the person stands and where the walk stops are resolved by the compiler's travel service.
