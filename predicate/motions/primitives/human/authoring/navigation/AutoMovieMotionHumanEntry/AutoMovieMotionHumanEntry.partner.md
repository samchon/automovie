# packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.partner

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.partner

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.partner #b07d134 Read the whole method. -->

Motion primitive. It declares the other performer an act needs as a requirement with a `partner` list of one entry. It calls nothing. `packages/motions/src/internal/action-entry/admitHumanEntryRequirement.ts#admitHumanEntryRequirement` reads each named partner when the entry is admitted and refuses one it cannot find.
