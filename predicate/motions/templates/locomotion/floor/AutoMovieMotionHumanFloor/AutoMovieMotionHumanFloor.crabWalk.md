# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crabWalk

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crabWalk

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crabWalk #ff76fb7 Read the template, floorCrabWalk, prepareCrabWalk and prepareHumanOperand. -->

Motion template. It declares walking chest up on hands and feet to a place, and returns the prepared action or its findings. `packages/motions/src/internal/floor/floorCrabWalk.ts#floorCrabWalk` takes the clock and the part from `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareCrabWalk`, names the arrival, and states the cut to rising with `packages/motions/src/internal/action-cuts/defineHumanCuts.ts#defineHumanCuts`. The part is a `crawl` operation, which `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` does not serve, so the walk is refused at present.
