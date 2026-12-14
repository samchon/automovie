import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { prepareHumanLegChange } from "../action-preparation/prepareHumanLegChange";
import type { IHumanChangeKey } from "./IHumanChangeKey";
import { prepareHumanTrunkChange } from "./prepareHumanTrunkChange";

/*
 * Additive layers store the difference from a reference, as in ozz-animation
 * 744eb9d, include/ozz/animation/offline/additive_animation_builder.h.
 */
/**
 * Prepare keyed postures as additive changes over the motion beneath.
 *
 * Root and joint differences ride their base. Planted legs close on the
 * keyed ankle goals, and changes within film refinement add no track.
 */
export function prepareHumanChange(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IHumanChangeKey[],
  start: number,
  end: number,
  trunk: readonly IAutoMovieMotionHumanPreparedTrack[] = prepareHumanTrunkChange(
    keys,
    start,
    end,
  ),
): IAutoMovieMotionHumanPreparedTrack[] {
  return [
    ...trunk,
    ...prepareHumanLegChange(context, keys, "left", start, end),
    ...prepareHumanLegChange(context, keys, "right", start, end),
  ];
}
