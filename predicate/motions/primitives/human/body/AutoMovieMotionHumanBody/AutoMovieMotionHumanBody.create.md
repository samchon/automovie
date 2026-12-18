# packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.create

## @evidence ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.create

Motion primitive. `create` returns a performer's prepared `IAutoMovieMotionHumanBody`. It calls the local `createResult` with the rig, profile, measures and sex, throws a `RangeError` carrying the first finding's reason when that fails, and returns the value otherwise. The preparation is `packages/motions/src/internal/motion-compiler/body/createHumanBody.ts#createHumanBody`, a motion compiler service; the primitive derives nothing.
