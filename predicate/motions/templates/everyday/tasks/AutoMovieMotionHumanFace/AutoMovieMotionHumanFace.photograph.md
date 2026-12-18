# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.photograph

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.photograph

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.photograph #6f703b2 Opened the method, HABIT_ROWS.ts, PHOTOGRAPH_SITES.ts and playFaceTask.ts. -->

Motion template for taking a photograph through a viewfinder. Paths are under `packages/motions/src/`. The method adds the row `photograph` of `internal/face-gestures/hand-to-face-rows/HABIT_ROWS.ts#HABIT_ROWS` and the camera sites of `internal/face-gestures/hand-to-face-rows/PHOTOGRAPH_SITES.ts#PHOTOGRAPH_SITES` (screen point, support handle and lens aim at the caller's target) and calls `handToFace`, so `internal/face-gestures/playFaceTask.ts#playFaceTask` states the aimed target and the second grip. Aiming and both arms are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
