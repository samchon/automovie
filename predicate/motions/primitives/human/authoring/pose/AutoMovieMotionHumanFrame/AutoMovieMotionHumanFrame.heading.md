# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.heading

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.heading

Motion primitive giving the floor heading of a world rotation in degrees. It forwards to `packages/motions/src/internal/reference-frames/humanFrameHeading.ts#humanFrameHeading`.

That function rotates +Z by the quaternion and reads the angle of its floor projection. It depends on the passed rotation alone, a change of representation, and reads no body or scene.
