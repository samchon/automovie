# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.fanSelf

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.fanSelf

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.fanSelf #c5806cf Opened the method, HABIT_ROWS.ts and playFaceTask.ts. -->

Motion template for fanning beside the face. Paths are under `packages/motions/src/`. With a held fan, the method copies the row `fanSelf` of `internal/face-gestures/hand-to-face-rows/HABIT_ROWS.ts#HABIT_ROWS` with the caller's clearance and calls `handToFace`, which runs `internal/face-gestures/playFaceTask.ts#playFaceTask`; with a free hand it asks the public `AutoMovieMotionHumanEveryday.gesture` for a wave of six beats. It computes nothing; both motions are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
