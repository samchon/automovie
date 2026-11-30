import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingTiming,
} from "@automovie/interface";

import { motionMeeting } from "../../compose/internal/motionMeeting";
import { touchClock } from "./touchClock";

/*
 * The fixed phrase both roles of a hand kiss share, with the same contact
 * and departure instants read from their meeting.
 */
export function kissClock(
  context: IAutoMovieMotionHumanActionContext,
  meeting: IAutoMovieMotionMeeting,
): touchClock.IContact {
  const local: IAutoMovieMotionMeetingTiming = motionMeeting.local(
    meeting,
    context.start,
  );
  return touchClock.phrase(context, {
    reach: local.ready,
    hold: local.relax - local.ready,
    fixed: true,
    contactEvents: true,
  });
}
