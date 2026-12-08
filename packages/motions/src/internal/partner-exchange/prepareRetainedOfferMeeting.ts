import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Validate the named free grip and resolve both roles' waist-height meeting. */
export function prepareRetainedOfferMeeting(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  handle: string,
  giver: IAutoMovieMotionHumanMeeting.IShareRole,
  receiver: IAutoMovieMotionHumanMeeting.IShareRole,
): IAutoMovieMotionHumanMeeting.IShared {
  if (!AutoMovieMotionHumanFrame.affords(context, { prop, sites: [handle], time: 0 }))
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "handle",
      value: handle,
      reason: `the offered prop ${prop} has no grip site named ${handle}`,
      fix: "name the offered prop and one of its free grip sites",
    });
  return AutoMovieMotionHumanMeeting.share(context, {
    kind: "handover",
    roles: [giver, receiver],
    prop,
  });
}
