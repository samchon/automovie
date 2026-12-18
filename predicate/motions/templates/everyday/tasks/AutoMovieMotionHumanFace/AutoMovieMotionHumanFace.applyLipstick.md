# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyLipstick

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyLipstick

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyLipstick #04b7369 Opened the method, HABIT_ROWS.ts, TOUCH_STROKES.ts and playFaceTask.ts. -->

Motion template for drawing a lipstick across the lips. Paths are under `packages/motions/src/`. The method selects the one-rub row `applyLipstick` of `internal/face-gestures/hand-to-face-rows/HABIT_ROWS.ts#HABIT_ROWS`; `internal/face-gestures/playFaceTask.ts#playFaceTask` states the rub from `internal/touch-contact/TOUCH_STROKES.ts#TOUCH_STROKES` across the face. The stroke and arm are computed in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
