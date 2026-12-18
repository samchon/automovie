# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.frame

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.frame

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.frame #0e2308a Read the function in full. -->

Names where the body stands, sits or kneels to use a site. The function only tags the props as a frame target of type `station` and returns it; it claims nothing and computes no distance.

The standing distance is left to the compiler's frame resolution, which handles the `station` kind when a step or base takes the target.
