import type { IAutoMovieVector3 } from "@automovie/interface";

import { type IWalkReachStance } from "../../locomotion/IWalkReachStance";
import type { ISide } from "./ISide";
import { lowered } from "./lowered";

/**
 * A leg's stance at the final lowering: a bearing one placed once, any other
 * where it is read.
 */
export function preparePlaced(
  side: ISide,
  drop: number,
): () => IWalkReachStance {
  const hip: IAutoMovieVector3 = lowered(side, drop);
  if (!side.bearing)
    return (): IWalkReachStance => side.stance(hip, side.pitch);
  const stance: IWalkReachStance = side.stance(hip, side.pitch);
  return (): IWalkReachStance => stance;
}
