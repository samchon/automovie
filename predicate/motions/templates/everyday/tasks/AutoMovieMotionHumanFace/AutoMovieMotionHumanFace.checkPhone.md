# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkPhone

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkPhone

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkPhone #382968c Opened the method, ROWS.ts, SHEET_SIGHT.ts, HEAD.ts, locateFaceTask.ts and playFaceTask.ts. -->

Motion template for reading a phone. Paths are under `packages/motions/src/`. The method sets the `screen` point and the kind `read` and calls `handToFace`, which runs `internal/face-gestures/playFaceTask.ts#playFaceTask`. The read row of `internal/face-gestures/hand-to-face-rows/ROWS.ts#ROWS` carries the sourced head flexion of `internal/face-gestures/hand-to-face-sheet/HEAD.ts#HEAD`, and `internal/face-gestures/locateFaceTask.ts#locateFaceTask` states the viewing frame from `internal/face-gestures/SHEET_SIGHT.ts#SHEET_SIGHT`. The pose is computed in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
