# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.cycles

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.cycles

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.cycles #0166f3d Read the function and declareHumanToolClock, declareHumanToolArm, declareHumanToolStroke and faceHumanToolWork in full. -->

This Motion primitive declares repeated one-handed work with a held hammer, saw, screwdriver or spoon. It returns an `IAutoMovieMotionHumanTimedOperation`, a phase clock and one `reachArm` operand, and only selects and joins declarations.

`packages/motions/src/internal/tool-use/declareHumanToolClock.ts#declareHumanToolClock` names an approach timed by the aim from the tool face to the work, a ready phase timed by an `of` operation and a recover phase timed by transport. `packages/motions/src/internal/tool-use/declareHumanToolArm.ts#declareHumanToolArm` states the contact goal and a repeated stroke with contact events, and returns to rest. Both take the stroke from `packages/motions/src/internal/tool-use/declareHumanToolStroke.ts#declareHumanToolStroke`, whose cycle shapes cite published hammering, sawing and turning measurements, and the work frame from `packages/motions/src/internal/tool-use/faceHumanToolWork.ts#faceHumanToolWork`. The compiler fits the arm, traces the stroke and sets all times when it prepares the operand.
