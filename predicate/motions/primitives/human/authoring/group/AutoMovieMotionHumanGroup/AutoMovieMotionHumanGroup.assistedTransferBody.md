# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.assistedTransferBody

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.assistedTransferBody

Motion primitive for one role of a helped change of seats, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>` from `packages/motions/src/internal/assisted-transitions/prepareAssistedTransferRole.ts#prepareAssistedTransferRole`.

That function declares the shared clock with `packages/motions/src/internal/assisted-transitions/declareAssistedTransferClock.ts#declareAssistedTransferClock` and, for the helped person, the seat supports with `packages/motions/src/internal/assisted-transitions/declareAssistedTransferSupport.ts#declareAssistedTransferSupport`. Contacts, the grip, the reach and the keyed postures are declarations. The motion compiler solves them inside `packages/motions/src/internal/assisted-transitions/ASSISTED_TRANSFER_HELPER.ts#ASSISTED_TRANSFER_HELPER` or `packages/motions/src/internal/assisted-transitions/ASSISTED_TRANSFER_HELPED.ts#ASSISTED_TRANSFER_HELPED`, the compositions built by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`.
