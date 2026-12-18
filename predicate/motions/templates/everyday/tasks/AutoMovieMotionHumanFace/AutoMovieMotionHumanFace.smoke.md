# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.smoke

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.smoke

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.smoke #27b34cc Opened the method, HABIT_ROWS.ts and playFaceTask.ts. -->

Motion template for a draw on a cigarette. Paths are under `packages/motions/src/`. The method selects the row `smoke` of `internal/face-gestures/hand-to-face-rows/HABIT_ROWS.ts#HABIT_ROWS` and states the dwell as a range between the two sourced means, which `internal/face-gestures/playFaceTask.ts#playFaceTask` turns into a `between` length declaration rather than a drawn number. The compiler draws the dwell and computes the motion in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
