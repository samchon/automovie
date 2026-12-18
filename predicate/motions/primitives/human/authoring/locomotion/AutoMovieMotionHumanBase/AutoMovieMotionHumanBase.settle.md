# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.settle

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.settle

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.settle #5384495 Read the whole method. -->

Motion primitive. It declares settling from the entry into a posture written in a live frame: a `settle` part with the target, frame, via points and window. No function runs. The motion compiler reads the frame and interpolates the pose. It returns `IAutoMovieMotionHumanPartSettle`, for which `prepareHumanOperand` has no `settle` branch yet; a settle waits for that compiler service.
