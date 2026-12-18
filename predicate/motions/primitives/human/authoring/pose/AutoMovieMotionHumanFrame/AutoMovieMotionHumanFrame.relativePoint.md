# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.relativePoint

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.relativePoint

Motion primitive naming a screenplay target as a frame that follows the performer, `IAutoMovieMotionFrameTarget`. It forwards to `packages/motions/src/internal/reference-frames/resolveRelativeHumanReferencePoint.ts#resolveRelativeHumanReferencePoint`.

That function builds a declaration by the target's kind: a `site` for a person, the performer's own region or a prop point, a `world`, root `offset` or stature-`proportional` record for a point, and the named place `ahead` for none. No position is read; the compiler resolves the frame when a holding operation prepares.
