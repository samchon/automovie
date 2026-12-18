# packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation.ts#AutoMovieMotionHumanNavigation.walkPath

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation.ts#AutoMovieMotionHumanNavigation.walkPath

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation.ts#AutoMovieMotionHumanNavigation.walkPath #60657a5 Read the method and floorPoint. -->

Motion primitive. It declares a route over a walkable floor as the `target` and `within` fields of an `IAutoMovieMotionHumanBase.IRoute`. It calls `packages/motions/src/internal/locomotion/floorPoint.ts#floorPoint`, which writes the destination as a `world` frame target with an identity rotation. It finds no path itself: the compiler's `baseTravel` service plans round the floor's edges, holes and solids.
