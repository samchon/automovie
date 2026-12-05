import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import { humanBaseStill } from "../stance-preparation/humanBaseStill";

/**
 * The base of an action that may be performed over another: the carrier's
 * posture, instant by instant, when the action is an overlay, and otherwise
 * the posture it was entered in, held on the supports given.
 * Parameter context: The action's context.
 * Parameter end: Seconds; the composed action's clock ends there.
 * Parameter contacts: The supports a held base stands on, ratios of the plan;
 * when absent, the supports the body rests on at the entry, held
 * throughout. A carrier declares its own.
 * Returns: The plan.
 */
export function humanBaseUnder(
  context: Pick<IAutoMovieMotionHumanActionContext, "carrier"> & {
    entry: Pick<IAutoMovieMotionHumanEntryState, "posture" | "supports">;
  },
  end: number,
  contacts?: readonly IAutoMovieMotionHumanContactWindow[],
): IAutoMovieMotionHumanActionPlan {
  const carrier: IAutoMovieMotionHumanActionContext.ICarrier | undefined =
    context.carrier;
  if (carrier === undefined)
    return humanBaseStill(
      end,
      context.entry.posture,
      contacts ??
        context.entry.supports.map(
          (s): IAutoMovieMotionHumanContactWindow => ({
            ...s,
            start: 0,
            end: 1,
          }),
        ),
    );
  return {
    end,
    events: [],
    contacts: [],
    posture: carrier.posture,
  };
}
