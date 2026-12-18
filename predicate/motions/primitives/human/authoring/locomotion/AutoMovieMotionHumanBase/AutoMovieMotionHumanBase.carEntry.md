# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.carEntry

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.carEntry

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.carEntry #8186461 Read the method, declareCarEntry and seatTarget. -->

Motion primitive. It declares a car entry on a clock of four phases with published or provisional seconds and the hold (1 when absent). The operation is a `sided` choice toward the seat: the direction names the seat's hold frame through `packages/motions/src/internal/base/seatTarget.ts#seatTarget`, or the carrier's root. Its two branches come from `packages/motions/src/internal/base/declareCarEntry.ts#declareCarEntry`, which only lists contacts and the seated posture key and names rests and holds through `seatTarget`; that function chooses a named site or a world frame and computes nothing. The motion compiler picks the near side and solves both legs: `prepareHumanOperand` reads the `sided` operand (`IAutoMovieMotionHumanPartSided`) and runs `packages/motions/src/internal/base/baseSupport.ts#baseSupport` on the chosen branch.
