# packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.openDoor

## @evidence ../../../../../packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.openDoor

<!-- @evidenceReview ../../../../../packages/motions/src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.openDoor #0a9da9f Read the function and its preparation in full. -->

Motion primitive. `openDoor` returns a prepared-action result and delegates to `packages/motions/src/internal/affordance/prepareHumanDoorOpening.ts#prepareHumanDoorOpening`, which declares two phases (an aimed reach to the handle site, then a hold that ends at the requested film time) and one `gripOn` operand on that handle with lean and step as recourse. It states no pose, path or duration figure of its own; the compiler times the reach and computes the hand, body and grip.
