# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.footwork

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.footwork

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.footwork #aa9d3d1 Read the whole method. -->

Motion primitive. It declares stepping onto footfalls: a `footwork` part whose footfalls, hip depths, weight shifts, clearance and stood prop are the caller's. It calls nothing. Arcs, weight transfer and leg poses are solved by `packages/motions/src/internal/base/baseFootwork.ts#baseFootwork` from this `IAutoMovieMotionHumanPartFootwork`.
