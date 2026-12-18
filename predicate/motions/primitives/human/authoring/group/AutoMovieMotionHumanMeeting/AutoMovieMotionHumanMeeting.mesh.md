# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.mesh

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.mesh

This Motion primitive declares one key pose shared by several performers, such as an embrace or a lift. It returns an `IAutoMovieMotionHumanPartMeetingPose` of type `meetingPose` with its props and calls nothing.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` passes it to `packages/motions/src/internal/motion-compiler/coupled/prepareMeetingPose.ts#prepareMeetingPose`. The compiler admits the roles, solves all bodies in one problem, refuses contacts or anchors it cannot meet with their amounts, and fits this performer's trunk and limbs over the window while keeping planted feet.
