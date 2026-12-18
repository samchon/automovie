# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareCrabWalk

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareCrabWalk

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareCrabWalk #e89033a Read the method and crawl. -->

Motion primitive. It declares a chest-up crawl with a settling and a crawling phase. It calls `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawl` with `chest` set to `up` and the three instants, and states each phase length as the span of that operation before or after `settled`. No duration is computed; the motion compiler times both phases. It returns an `IAutoMovieMotionHumanTimedOperation` of `IAutoMovieMotionHumanPartCrawl`; the dispatch and `timeHumanOperation` do not serve `crawl` yet, so the act waits for them.
