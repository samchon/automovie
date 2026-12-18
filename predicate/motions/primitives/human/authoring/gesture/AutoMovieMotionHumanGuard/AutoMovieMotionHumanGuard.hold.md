# packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.hold

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.hold

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.hold #c3a0201 Opened declareGuardHold with placeGlove, actBySide, AutoMovieMotionHumanReach.arm and both, and the compiler's prepareHumanOperand, readHumanSide, reachArm and reachBoth. -->

Motion primitive that keeps one glove or both at the guard. It returns `IAutoMovieMotionHumanOperand`. Its one call is `packages/motions/src/internal/guard-pose/declareGuardHold.ts#declareGuardHold`, which builds a declaration.

That builder states each hand as a fist goal in a frame measured from the head, ear, jaw, shoulder and forearm radius, with an elbow pole below the shoulder; its local `placeGlove` chooses the boxing or the other place from the style. It tags the records with `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.arm` or `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.both`, and wraps them in `packages/motions/src/internal/guard-pose/actBySide.ts#actBySide` when the lead is left open.

No glove position or elbow angle is computed here. The compiler's `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` reads the lead with `packages/motions/src/internal/motion-compiler/composition/readHumanSide.ts#readHumanSide` and solves the arms in `packages/motions/src/internal/reach/reachArm.ts#reachArm` and `packages/motions/src/internal/reach/reachBoth.ts#reachBoth`.
