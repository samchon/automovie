import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanReach, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { joinHumanParts } from "../part-composition/joinHumanParts";

import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";

/**
 * An arm moved through its stages as one trajectory: goals reached and held,
 * strokes repeated, paths traced, then back to rest at `back`, or left at the
 * last stage when `back` is absent (a lift, a take).
 */
export function reachArm<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { base, part } = AutoMovieMotionHumanReach.prepareArm(context, props);
  return joinHumanParts([...base, part]);
}
