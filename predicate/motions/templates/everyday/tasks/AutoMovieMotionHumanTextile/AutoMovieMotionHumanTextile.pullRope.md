# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.pullRope

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.pullRope

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.pullRope #3101aba Opened the method, handleTextile.ts, performLayered.ts, AutoMovieMotionHumanGrip.ts and prepareHumanOperand.ts. -->

Motion template for drawing a rope with two grips. Paths are under `packages/motions/src/`. The method gives the single `pulled` arrival, from the caller's stroke, to `internal/textile-actions/handleTextile.ts#handleTextile`, which declares each hand's grip with `primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on` on the two named particles and performs them with `internal/layered-action/performLayered.ts#performLayered`. `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` holds the layered composition and `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` computes the contacts and reaches.
