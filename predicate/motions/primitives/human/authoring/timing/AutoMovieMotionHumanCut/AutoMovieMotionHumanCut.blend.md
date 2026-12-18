# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.blend

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.blend

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.blend #df6d0c5 Opened the method and readHumanCutBlendSeconds.ts. -->

Motion primitive data read. It returns the `number` of seconds that a named blend stands for, through `packages/motions/src/internal/action-cuts/readHumanCutBlendSeconds.ts#readHumanCutBlendSeconds`, which looks up the `cut.<name>` entry of the `HUMAN_DEFAULT_ENTRIES` table. The number is the shared action data for a blend; it takes no body, scene or neighbouring action, and no compiler operation is replaced.
