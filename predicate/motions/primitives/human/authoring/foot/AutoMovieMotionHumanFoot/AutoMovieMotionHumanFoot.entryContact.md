# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.entryContact

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.entryContact

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.entryContact #7d4cc6f Read the whole method. -->

Motion primitive. It declares one `ISupportContact` whose effector is the named foot and optional `ball` point. The record is built from the two arguments alone, without any call. Where the foot bears at the entry is read by the motion compiler when it solves the support in `packages/motions/src/internal/base/baseSupport.ts#baseSupport`.
