# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.selfie

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.selfie

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.selfie #989db8b Opened the method, HABIT_ROWS.ts, locateFaceTask.ts and playFaceTask.ts. -->

Motion template for holding a phone out at eye level. Paths are under `packages/motions/src/`. The method selects the level-view row `selfie` of `internal/face-gestures/hand-to-face-rows/HABIT_ROWS.ts#HABIT_ROWS`; `internal/face-gestures/locateFaceTask.ts#locateFaceTask` then states a place a full arm ahead of the acting shoulder at eye height for `internal/face-gestures/playFaceTask.ts#playFaceTask`. The compiler computes the arm in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
