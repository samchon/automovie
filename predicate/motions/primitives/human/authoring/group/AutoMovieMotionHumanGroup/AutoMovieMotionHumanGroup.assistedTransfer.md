# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.assistedTransfer

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.assistedTransfer

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.assistedTransfer #58bb083 Opened the method and assistedTransferMutual.ts. -->

Motion primitive for a two-person transfer. It returns the `IAutoMovieMotionHumanMutual` record built by `packages/motions/src/internal/assisted-transitions/assistedTransferMutual.ts#assistedTransferMutual`: the name, the `helper` and `helped` roles, and an `act` function that copies the parameters and names the other performer as partner. It only assigns roles. Each role's motion is prepared by the compiler.
