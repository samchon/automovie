# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.travel

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.travel

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.travel #831f924 Read the function and measurePhaseLength. -->

Motion primitive. It states, as an `effector` distance record, which limb, effector and target an aimed or transport phase is timed over. No distance is measured here: `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength` asks for it when it times the phase and draws the performer's movement time from it.
