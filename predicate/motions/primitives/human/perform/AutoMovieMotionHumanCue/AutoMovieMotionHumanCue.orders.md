# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.orders

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.orders

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.orders #cb0ca7b Opened the method, placeOrderCues.ts and placeCueTrack.ts. -->

Motion primitive for a drill command track. It hands the authored orders to the compiler service `packages/motions/src/internal/motion-compiler/film/cues/placeOrderCues.ts#placeOrderCues`.

That service sorts the commands by their screenplay seconds, subtracts each caution lead to place the preparatory word, and refuses a caution before the film or at or before the previous execution. A declared `orders` track reaches the same service through `placeCueTrack`. The method itself holds no arithmetic.
