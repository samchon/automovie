# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieOn

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieOn

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieOn #c80b913 Read the whole method. -->

Motion primitive. It declares lying down on furniture from an edge, or sitting up there: a `lieOn` part with the prop, surface, edge, position, direction and instants. Nothing is computed; the motion compiler reads the prop's surface and solves the transition. That is `packages/motions/src/internal/base/baseLieOn.ts#baseLieOn`, given the `IAutoMovieMotionHumanPartLieOn`.
