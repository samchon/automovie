# packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.delivery

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.delivery

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.delivery #dcd9af9 Read the whole method, which calls nothing, and the compiler's measurePhaseLength and measurePhaseEntered. -->

Motion primitive declaring the clock of one blow. It returns `IAutoMovieMotionHumanPhasesEntered`: the family, the contact event, the hand, the same-hand and alternating interval ranges, the share when given, the floor `least` and the lone delivery range as `otherwise`. It calls no function and every field copies the caller's data.

The seconds depend on the blow the action was entered from, so the compiler computes them: `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength` sends an `entered` length to `packages/motions/src/internal/phase-clock/measurePhaseEntered.ts#measurePhaseEntered`, which reads the earlier event and the hand that struck.
