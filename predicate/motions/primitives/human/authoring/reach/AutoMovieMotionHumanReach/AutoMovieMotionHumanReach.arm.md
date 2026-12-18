# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.arm

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.arm

Motion primitive. It tags the author's arm, stages, instants, recourse and clearance as a `reachArm` part and adds nothing. The path, the arm's solution and the refusal of a goal out of reach are computed by `packages/motions/src/internal/reach/reachArm.ts#reachArm`, which `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` calls.
