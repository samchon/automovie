# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.lightCigarette

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.lightCigarette

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.lightCigarette #43739c5 Opened the method, HABIT_ROWS.ts, locateFaceTask.ts and playFaceTask.ts. -->

Motion template for bringing a flame to an implied cigarette. Paths are under `packages/motions/src/`. The method selects the row `lightCigarette` of `internal/face-gestures/hand-to-face-rows/HABIT_ROWS.ts#HABIT_ROWS`, whose level place stands 7 cm out from the lips as `internal/face-gestures/locateFaceTask.ts#locateFaceTask` states it, and passes it to `internal/face-gestures/playFaceTask.ts#playFaceTask`. Nothing touches; the hand's approach is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
