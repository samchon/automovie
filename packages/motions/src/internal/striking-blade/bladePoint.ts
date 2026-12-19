import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanSword,
} from "@automovie/interface";
import { bladeAxis } from "./bladeAxis";

/** Name a point along the held blade, or the bare palm of the blade hand without one. */
export function bladePoint(
  wield: IAutoMovieMotionHumanSword.IWield,
  along: number,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanEffector {
  return wield.blade === undefined
    ? { type: "hand", side, surface: "palm" }
    : { type: "held", prop: wield.blade, axis: bladeAxis(wield), along };
}
