# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.start

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.start

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.start #035a7ba Opened the method, readHumanRepeatStart.ts, traceStart.ts and findMeetingPlace.ts. -->

Public read of where a repeated stroke begins, for an approach goal. It returns `IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null>` and forwards to `packages/motions/src/internal/repeat-placement/readHumanRepeatStart.ts#readHumanRepeatStart`. A between, slide or pivot stroke's stated target comes back unchanged. A trace asks the compiler's `packages/motions/src/internal/trace/traceStart.ts#traceStart` and a meeting its `packages/motions/src/internal/motion-compiler/coupled/findMeetingPlace.ts#findMeetingPlace`. A twist, an aim, a joint stroke or an orbit is refused. Nothing here solves a pose.
