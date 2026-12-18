# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawlDown

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawlDown

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawlDown #23f4b12 Read the template, floorCrawlDown, defineHumanCuts and prepareBaseCrawlDescent. -->

Motion template. It declares lowering from standing to hands and knees and returns the prepared action or its findings. `packages/motions/src/internal/floor/floorCrawlDown.ts#floorCrawlDown` states three fixed phases from the authored seconds, a `crawlDown` part from `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawlDown`, and a cut to crawling built by `packages/motions/src/internal/action-cuts/defineHumanCuts.ts#defineHumanCuts`. `packages/motions/src/internal/floor/prepareFloorBase.ts#prepareFloorBase` makes the part the base. The descent is solved by `packages/motions/src/internal/floor-support/crawl/prepareBaseCrawlDescent.ts#prepareBaseCrawlDescent`, which admits a standing entry with both feet on the ground plane and refuses a prone posture.
