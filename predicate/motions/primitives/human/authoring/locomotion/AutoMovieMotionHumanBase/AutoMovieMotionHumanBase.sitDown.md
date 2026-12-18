# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.sitDown

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.sitDown

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.sitDown #3972cda Read the method, declareSitting and SEATED_POSTURES. -->

Motion primitive. It declares sitting down as supports and posture keys. It calls `packages/motions/src/internal/base/declareSitting.ts#declareSitting`, which only builds the record: foot contacts, a pelvis contact targeting the seat or the given frame, a crossed left foot as a proportional target in hip half-widths, a forward key at the published trunk pitch, and the seated key taken from `packages/motions/src/internal/base/SEATED_POSTURES.ts#SEATED_POSTURES`, the action's own data. No pose is solved; the motion compiler reaches the seat with the actual body in `packages/motions/src/internal/base/baseSupport.ts#baseSupport`, which receives the `IAutoMovieMotionHumanPartSupport`.
