# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.wait

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.wait

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.wait #e42b932 Read the function and preparePhaseUntil in full. -->

A phase length that ends after another performer's event. It returns a length of type `until` against the partner's action, with the given delay or, when none is given, the performer's own reaction latency to a stimulus named `partner.event`. It composes strings and objects only.

When a clock reaches that phase, `packages/motions/src/internal/phase-clock/preparePhaseUntil.ts#preparePhaseUntil` finds the placed action and its event and sets the phase so that it closes at that time, plus the measured delay. It refuses a delay that itself waits on another instant.
