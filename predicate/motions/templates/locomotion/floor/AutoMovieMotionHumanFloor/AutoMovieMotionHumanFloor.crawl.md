# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawl

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawl

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawl #d75064f Read the template, floorCrawl, declareEverydayBalance and prepareHumanOperand. -->

Motion template. It declares getting down and crawling a counted number of cycles in the chosen pattern, and returns the prepared action or its findings. `packages/motions/src/internal/floor/floorCrawl.ts#floorCrawl` takes `knees` when no pattern is given, states the `settling` and `down` phases, a part from `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawl`, and the asked balance through `packages/motions/src/internal/everyday/declareEverydayBalance.ts#declareEverydayBalance`. The phases are lengths of the crawl operation itself, read by `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength`. `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` does not serve the `crawl` operation yet, so the action is refused.
