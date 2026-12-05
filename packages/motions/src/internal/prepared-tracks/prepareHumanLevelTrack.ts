import type { IAutoMovieMotionHumanPreparedLevel } from "@automovie/interface";

import type { IHumanLevelTrackKeys } from "./IHumanLevelTrackKeys";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

/**
 * A bone's axis kept on world up, or another world direction, as a level track.
 */
export function prepareHumanLevelTrack(
  keys: IHumanLevelTrackKeys,
): IAutoMovieMotionHumanPreparedLevel {
  return {
    type: "level",
    ...prepareHumanTrackBase(keys),
    bone: keys.bone,
    axis: keys.axis,
    toward: keys.toward ?? { x: 0, y: 1, z: 0 },
  };
}
