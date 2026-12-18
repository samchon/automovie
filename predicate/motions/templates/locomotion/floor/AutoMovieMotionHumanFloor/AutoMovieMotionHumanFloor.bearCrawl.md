# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.bearCrawl

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.bearCrawl

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.bearCrawl #dd90998 Read the template and floorCrawl. -->

Motion template. It is the crawl of `packages/motions/src/internal/floor/floorCrawl.ts#floorCrawl` with the pattern fixed to `bear`, so the knees are declared off the floor, and returns the prepared action or its findings. It states no seconds or poses of its own. The `crawl` operation it declares is not yet served by `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`, so the action is refused until then.
