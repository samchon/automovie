import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStrikingLegBendBody } from "./IStrikingLegBendBody";
import { readStrikingLegBendOffset } from "./readStrikingLegBendOffset";

/**
 * Place the knee hint one shank above the ankle and half a shank forward along
 * the foot.
 */
export function readStrikingLegBend(
  body: IStrikingLegBendBody,
  foot: IAutoMovieMotionHumanFoot.IPlacement,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    foot.ankle,
    readStrikingLegBendOffset(body, foot.rotation),
  );
}
