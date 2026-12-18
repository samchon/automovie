# packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.composeDrill

## @evidence ../../../../../packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.composeDrill

<!-- @evidenceReview ../../../../../packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.composeDrill #0d6e271 Opened the method and prepareCannonDrillChain.ts. -->

Motion template that joins the crew's six duties into one chain. Paths are under `packages/motions/src/`. It forwards to `internal/cannon-drill/prepareCannonDrillChain.ts#prepareCannonDrillChain` with its duties, which refuses a performer taking two stations and declares each duty on its performer's chain (`play` and `sync` on the cue of the one before, a fresh chain from `primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.subject` for a second branch) in a parallel `AutoMovieCoreChain` of `@automovie/core`. It computes no motion; the cue times are resolved when the chain is compiled.
