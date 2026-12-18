# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.push

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.push

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.push #a386249 Read the function, the operand dispatch and prepareCustodyPush in full; the function only wraps its props. -->

This Motion primitive declares pushing, pulling or dragging a carrier by its handles, against a stated resistance, on an optional path. It returns an `IAutoMovieMotionHumanPartCustodyPush`, the operand `custodyPush` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` calls `packages/motions/src/internal/prepared-tracks/prepareCustodyPush.ts#prepareCustodyPush`. The compiler measures the effort, crouches for low handles, traces the carrier's course, leans the trunk into the load, chooses a grasp on each handle that survives the whole course, fits each arm to the moving handle and adds the finger joints, grip contacts and the carrier's track.
