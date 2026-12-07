import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanReach, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanDefault } from "@automovie/interface";
import { measureHumanReachMargin as marginReach } from "../reach-placement/measureHumanReachMargin";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareHumanReachWrap } from "../prepared-tracks/prepareHumanReachWrap";

/**
 * Wrap one arm around a stationary partner from behind.
 */
export function reachWrap<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IWrap<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const margin: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" });
  return prepareHumanReachWrap(
    context,
    props,
    marginReach(
      { type: "bend", least: margin.value },
      context.body.measure.upperArm,
      context.body.measure.forearm,
    ),
    margin.use,
  );
}
