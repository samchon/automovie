# packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.narrow

## @evidence ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.narrow

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.narrow #549dba4 Read the primitive file and narrowHumanBody in full. -->

Motion primitive. `narrow` returns a body with narrowed joint ranges. It passes the body and the ranges to the motion compiler's `packages/motions/src/internal/motion-compiler/body/narrowHumanBody.ts#narrowHumanBody`, which narrows each named joint's constraint on the source rig and rebuilds the chains, clamp, settled joints and limb reads that depend on them. The primitive computes nothing.
