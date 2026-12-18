# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.claim

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.claim

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.claim #3847cd3 Read the function, compileHumanPart and prepareHumanSlotClaim in full. -->

This Motion primitive declares that a performer occupies a site for a window. It returns an `IAutoMovieMotionHumanPartClaim` of type `claim` with the authored entity, site, role, hand and instants, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/compileHumanPart.ts#compileHumanPart` routes it to `packages/motions/src/internal/human-slot/prepareHumanSlotClaim.ts#prepareHumanSlotClaim`, which names the holder from the performer and the hand, converts the instants to seconds, keeps `after` as an open end and returns a part with that claim and no track.
