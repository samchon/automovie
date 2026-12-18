# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.solve

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.solve

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.solve #ea955f7 Read the whole function, which calls nothing, and reachArm.ts. -->

Motion primitive. Despite its name it solves nothing: it returns the constant declaration `IAutoMovieMotionHumanReachStrain` (`{ type: "strain" }`) and calls nothing.

Choosing the elbow that strains the arm least is computed by the compiler's `packages/motions/src/internal/reach/reachArm.ts#reachArm` when it prepares the reach carrying this request.
