# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.floor

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.floor

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.floor #43c21f3 Opened the method and prepareHumanReferenceFloor.ts. -->

Motion primitive giving the readers of a floor frame, `IAutoMovieMotionHumanFrame.IFloor`. It forwards the origin and heading to `packages/motions/src/internal/reference-frames/prepareHumanReferenceFloor.ts#prepareHumanReferenceFloor`.

That function copies the origin, binds the frame through the crawl `prepareHumanFrame`, and returns the forward vector from `humanFrameForward`, the turn from `humanFrameTurn` and point transforms between the frame and the world. Every value is arithmetic on the passed origin and heading alone: no body, scene or neighbouring action is read, so nothing would be computed again when they change. It is a change of representation of the authored frame, not a calculation the motion compiler owns.
