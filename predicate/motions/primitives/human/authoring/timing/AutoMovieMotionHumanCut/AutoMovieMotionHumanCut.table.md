# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.table

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.table

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.table #f9f8634 Opened the method, defineHumanCuts.ts, defineHumanCutRow.ts and readHumanCutBlendSeconds.ts. -->

Motion primitive that declares an action's whole cut table, the `interrupts` of `IAutoMovieMotionHumanActionLaw`. It calls `packages/motions/src/internal/action-cuts/defineHumanCuts.ts#defineHumanCuts`, which groups the given rows by target and states each with `packages/motions/src/internal/action-cuts/defineHumanCutRow.ts#defineHumanCutRow`; a named blend goes through `packages/motions/src/internal/action-cuts/readHumanCutBlendSeconds.ts#readHumanCutBlendSeconds`. Grouping given rows reads nothing about a body or scene. The compiler chooses the row that applies when it compiles the film.
