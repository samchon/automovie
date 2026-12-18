# packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.ts#AutoMovieMotionHumanClearance.keep

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.ts#AutoMovieMotionHumanClearance.keep

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.ts#AutoMovieMotionHumanClearance.keep #75ab9cd Read the function and prepareKeepClear. -->

Motion primitive. It declares that parts of the body stay off a surface or fit through an opening, as a `keepClear` part with the regions, obstacle, gap and passage. It computes nothing. The least bending that clears the obstacle is solved by `packages/motions/src/internal/motion-compiler/coupled/prepareKeepClear.ts#prepareKeepClear`.
