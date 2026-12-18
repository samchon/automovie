# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.of

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.of

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.of #8570aeb Opened the method and resolveHumanDominance.ts. -->

Motion primitive read of performer data. It returns `IAutoMovieMotionHumanDominance` from the context, or, for a context built outside a performance, from `packages/motions/src/internal/human-performance-reading/resolveHumanDominance.ts#resolveHumanDominance`, which fills a right hand and the same foot into an empty record. The performance resolves this once per performer; nothing about the body or scene is computed here.
