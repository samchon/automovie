# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawl

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawl

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawl #5d69a4e Read the whole method. -->

Motion primitive. It declares crawling with the chest down or up, as a `crawl` part with the bearing parts, distance and window. It calls nothing; gait order and limb placement are the motion compiler's. The declaration is `IAutoMovieMotionHumanPartCrawl`, not yet served by `prepareHumanOperand`, so it waits for that service.
