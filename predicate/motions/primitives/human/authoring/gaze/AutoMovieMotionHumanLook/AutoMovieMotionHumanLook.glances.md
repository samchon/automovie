# packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.glances

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.glances

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.glances #ffd120a Opened the method and groupGlances in the same file, and searched packages for the gazeAlternation discriminant. -->

Motion primitive for a two-person conversation. It copies each turn with the partner as addressee and returns the declaration `IAutoMovieMotionGazeAlternation` through `packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances`. It computes nothing.

No compiler operation consumes `gazeAlternation` yet: the discriminant appears only in the interface type and this declaration, so the playing of the dwells is a missing compiler service, not work done here.
