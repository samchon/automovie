# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.rubEyes

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.rubEyes

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.rubEyes #2390ae9 Opened the method, HABIT_ROWS.ts and playFaceTask.ts. -->

Motion template for rubbing the nose bridge. Paths are under `packages/motions/src/`. The method selects the two-stroke row `rubEyes` of `internal/face-gestures/hand-to-face-rows/HABIT_ROWS.ts#HABIT_ROWS` and passes it through `handToFace` to `internal/face-gestures/playFaceTask.ts#playFaceTask`. Only the compiler, at `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`, computes the hand's path.
