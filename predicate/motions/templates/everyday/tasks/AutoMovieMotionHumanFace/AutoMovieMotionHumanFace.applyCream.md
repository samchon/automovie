# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyCream

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyCream

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyCream #a3cc568 Opened the method, HABIT_ROWS.ts and playFaceTask.ts. -->

Motion template for spreading cream on both cheeks. Paths are under `packages/motions/src/`. The method selects the row `applyCream` of `internal/face-gestures/hand-to-face-rows/HABIT_ROWS.ts#HABIT_ROWS`, which names a second cheek, so `internal/face-gestures/playFaceTask.ts#playFaceTask` declares both arms at once. The two strokes are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
