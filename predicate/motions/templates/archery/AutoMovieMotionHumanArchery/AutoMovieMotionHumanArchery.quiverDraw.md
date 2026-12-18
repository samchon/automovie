# packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.quiverDraw

## @evidence ../../../../../packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.quiverDraw

<!-- @evidenceReview ../../../../../packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.quiverDraw #9f6f280 Opened the method, keep and performLayered.ts. -->

Motion template that draws an arrow from a quiver into the drawing hand. Paths are under `packages/motions/src/`. It declares the arrow's site and the clear point (the quiver's socket line, or the carry place), phases timed by the aimed reach, grip load and lift, a precision grip from `primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on` with the reach length from `primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.travel`, and the bow hand's carry. It runs `internal/layered-action/performLayered.ts#performLayered`; the reach, lift and grip are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
