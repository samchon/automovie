# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.share

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.share

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.share #44a8ee1 Read the function, declareHumanMeetingShare, the kind table and readMeetingFrame in full. -->

This Motion primitive names the place each role takes in one kind of shared contact. It forwards to `packages/motions/src/internal/meeting-contacts/declareHumanMeetingShare.ts#declareHumanMeetingShare`, which gives every role a frame target of type `meeting` and copies the width, dwell and amplitude of the kind from `packages/motions/src/internal/meeting-contacts/HUMAN_MEETING_KINDS.ts#HUMAN_MEETING_KINDS`. It computes no point.

The compiler computes the place when a goal reads the frame: `packages/motions/src/internal/motion-compiler/coupled/readMeetingFrame.ts#readMeetingFrame` checks the cast and each role's hand, solves the shared meeting from both bodies or the named point, and turns the contact by the kind's facing.
