# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.kinds

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.kinds

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.kinds #75928ad Read the function, the kind table and its two builders in full. -->

A catalog reader, not a motion. It returns a deep copy of the table of shared contacts so that a caller cannot change the source.

The table is `packages/motions/src/internal/meeting-contacts/HUMAN_MEETING_KINDS.ts#HUMAN_MEETING_KINDS`, built with `packages/motions/src/internal/meeting-contacts/createHumanMeetingHand.ts#createHumanMeetingHand` and `packages/motions/src/internal/meeting-contacts/createHumanMeetingContactDwell.ts#createHumanMeetingContactDwell`. Each kind states the roles, their surfaces, heights and facings, the contact width and a skill-scaled dwell. Every dwell is labeled provisional in the table, with the measurement it lacks.
