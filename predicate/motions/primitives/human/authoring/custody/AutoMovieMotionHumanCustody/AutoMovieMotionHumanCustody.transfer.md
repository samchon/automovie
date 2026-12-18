# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.transfer

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.transfer

This Motion primitive declares that a prop changes holder at one instant while no body moves. It returns an `IAutoMovieMotionHumanPartCustodyTransfer`, the operand `custodyTransfer` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` calls `packages/motions/src/internal/motion-compiler/grip/prepareCustodyTransfer.ts#prepareCustodyTransfer`. The service ends the losing hand's grip at the instant, then either mounts the prop on a declared contact of another prop, leaves the taking to another performer, or gives the empty taking hand a hold with the digits shown beneath at that second and publishes a `taken` event.
