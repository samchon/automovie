import type {
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanSword,
} from "@automovie/interface";
import { bladeAxis } from "./bladeAxis";

/** Name a point along the held blade, or the bare palm without one. */
export function bladePoint(
  wield: IAutoMovieMotionHumanSword.IWield,
  along: number,
): IAutoMovieMotionHumanEffector {
  return wield.blade === undefined
    ? { type: "hand", side: wield.hand ?? "right", surface: "palm" }
    : { type: "held", prop: wield.blade, axis: bladeAxis(wield), along };
}
