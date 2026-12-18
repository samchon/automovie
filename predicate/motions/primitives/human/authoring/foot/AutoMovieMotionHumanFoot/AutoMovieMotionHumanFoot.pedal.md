# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pedal

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pedal

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pedal #ef489d0 Read the method and plant. -->

Motion primitive. It declares the ball of a foot tracking a live pedal from `start` to `end`, with the press described by the pedal's articulation, pivot, the caller's strokes and the staging. It calls only `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant`. It names the references and computes nothing about the pedal's motion; the motion compiler reads the pedal and places the foot: `IAutoMovieMotionHumanPartFootPlant` is executed by `packages/motions/src/internal/foot/footPlant.ts#footPlant`.
