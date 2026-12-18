# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkWatch

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkWatch

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkWatch #2c42d59 Opened the method, HABIT_ROWS.ts, playFaceTask.ts and locateFaceTask.ts. -->

Motion template for reading a watch on the left wrist. Paths are under `packages/motions/src/`. The method states `hand: "left"` and the row `checkWatch` of `internal/face-gestures/hand-to-face-rows/HABIT_ROWS.ts#HABIT_ROWS` and gives them to the public `handToFace`, which runs `internal/face-gestures/playFaceTask.ts#playFaceTask`. It computes nothing; the compiler computes the arm in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
