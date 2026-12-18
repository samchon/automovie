# packages/motions/src/primitives/human/law/AutoMovieMotionHumanActionRow.ts#AutoMovieMotionHumanActionRow.of

## @evidence ../../../../../../packages/motions/src/primitives/human/law/AutoMovieMotionHumanActionRow.ts#AutoMovieMotionHumanActionRow.of

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/law/AutoMovieMotionHumanActionRow.ts#AutoMovieMotionHumanActionRow.of #87012a8 Opened the method and actionRowOf.ts. -->

Declaration of a named row of an existing action law. It returns `packages/motions/src/internal/action-row/actionRowOf.ts#actionRowOf`, which builds a law record under the new name.

The record merges the fixed parameters over the given ones and otherwise hands `plan`, `demands`, `plants` and the law's flags through unchanged. No number is derived; whatever the row's plan declares is prepared by the compiler exactly as for the original law.
