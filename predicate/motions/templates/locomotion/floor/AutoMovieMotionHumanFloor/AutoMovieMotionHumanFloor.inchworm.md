# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.inchworm

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.inchworm

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.inchworm #1e502e7 Read the template and floorCrawl. -->

Motion template. It declares the inchworm, the hands walking out to a plank and the feet following, by calling `packages/motions/src/internal/floor/floorCrawl.ts#floorCrawl` with the pattern fixed to `inchworm`; it names no decisive instant, and returns the prepared action or its findings. Its `crawl` operation has no server in `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`, so the compiler refuses it for now.
