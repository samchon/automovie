# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.row

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.row

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.row #6a908d7 Opened the method, defineHumanCutRow.ts and readHumanCutBlendSeconds.ts. -->

Motion primitive that declares one cut as an `IAutoMovieMotionHumanInterruptRow`: the legal window, the kind, the entry, what is kept and the blend. It calls `packages/motions/src/internal/action-cuts/defineHumanCutRow.ts#defineHumanCutRow`, which fills the `inertialize` kind and zero entry, resolves a named window from the `HUMAN_CUT_WINDOWS` table and a named blend through `packages/motions/src/internal/action-cuts/readHumanCutBlendSeconds.ts#readHumanCutBlendSeconds`. All of this is the action's data; the compiler applies the row when a film is compiled and judges the cut there.
