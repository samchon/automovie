# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawlDown

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawlDown

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawlDown #6ca0dee Read the whole method. -->

Motion primitive. It declares going from standing onto hands and knees or onto the front, as a `crawlDown` part with the instants and the posture reached. No call is made; the motion compiler brings the body down in `packages/motions/src/internal/floor-support/crawl/prepareBaseCrawlDescent.ts#prepareBaseCrawlDescent`, from the `IAutoMovieMotionHumanPartCrawlDown`. The service takes a standing entry onto hands and knees on flat ground and refuses the `prone` posture and any raised or tilted support, so lying on the front is not reachable through it.
