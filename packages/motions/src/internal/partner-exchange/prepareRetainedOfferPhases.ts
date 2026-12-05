import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanExchange } from "../../handling/AutoMovieMotionHumanExchange";

type RetainedCue = "offered" | "offerEnd" | "stopped";

type RetainedInstant = "start" | "approach" | "contact" | "release" | "end" | RetainedCue;

/** Keep the giving and receiving cues on the same meeting clock. */
export function prepareRetainedOfferPhases(
  context: IAutoMovieMotionHumanActionContext,
  meeting: IAutoMovieMotionHumanMeeting.IShared,
  outcome: AutoMovieMotionHumanExchange.RetainedOutcome,
  names: Readonly<Partial<Record<"contact" | "release", RetainedCue>>>,
): IAutoMovieMotionHumanPhases<RetainedInstant> {
  return AutoMovieMotionHumanPhases.sequence<"approach" | "contact" | "release", RetainedCue>(
    context,
    {
      phases: [
        { name: "approach", length: meeting.time, fixed: true, event: false },
        {
          name: "contact",
          length: outcome === "withdraw"
            ? 0
            : AutoMovieMotionHumanMeeting.dwell(meeting),
          fixed: true,
          event: false,
        },
        { name: "release", length: meeting.time, fixed: true, event: false },
      ],
      names,
    },
  );
}
