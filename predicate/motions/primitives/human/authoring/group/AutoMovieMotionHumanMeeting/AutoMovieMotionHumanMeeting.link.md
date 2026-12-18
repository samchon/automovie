# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.link

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.link

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.link #8ffbc55 Read the function, the operand dispatch and readHumanMeetingLinkPart in full. -->

This Motion primitive declares keeping hands, a forearm, an elbow or the chest on a moving partner, leading or following. It returns an `IAutoMovieMotionHumanPartMeetingLink` of type `meetingLink` with its props and calls nothing.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` answers with `packages/motions/src/internal/linked-meeting/readHumanMeetingLinkPart.ts#readHumanMeetingLinkPart`. A prepared pair returns the role that matches this performer, body and clock and refuses any other. Otherwise the compiler fits the requested partner hold itself.
