# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.blowNose

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.blowNose

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.blowNose #67a91db Opened the method, HABIT_ROWS.ts and playFaceTask.ts. -->

Motion template for bowing to a tissue. Paths are under `packages/motions/src/`. The method copies the row `blowNose` of `internal/face-gestures/hand-to-face-rows/HABIT_ROWS.ts#HABIT_ROWS` with the caller's head bow and passes it to `handToFace`. `internal/face-gestures/playFaceTask.ts#playFaceTask` states half of the bow on the neck and half on the head as a pose declaration. The bow and the arm are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
