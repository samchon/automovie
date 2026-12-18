# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lap

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lap

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lap #c28c7f5 Read the method, sitDown and declareSitting. -->

Motion primitive. It declares sitting on a seated partner's lap: the seat is the named place `lap` of the partner entity, with the caller's instants. It calls `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.sitDown`, whose `packages/motions/src/internal/base/declareSitting.ts#declareSitting` treats that frame target as the pelvis goal. The partner's thighs are located by `packages/motions/src/internal/base/baseSupport.ts#baseSupport` from the returned `IAutoMovieMotionHumanPartSupport`.
