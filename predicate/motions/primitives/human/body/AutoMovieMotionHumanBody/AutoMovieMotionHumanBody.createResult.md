# packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.createResult

## @evidence ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.createResult

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.createResult #6353bb0 Read the primitive file and createHumanBody in full. -->

Motion primitive. `createResult` returns an `IAutoMovieResult` of the prepared body, forwarding the rig, profile, measures and sex to the motion compiler's `packages/motions/src/internal/motion-compiler/body/createHumanBody.ts#createHumanBody`. Rest joints, surfaces, chains, mass, colliders, the upright and relaxed stance solves and the deferred properties are all computed there. The primitive computes nothing.
