import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit a seated entry with a flat plant on both feet.
 */
export function admitBase(
  kind: IAutoMovieMotionHumanEntryState["base"]["kind"],
  seat: IAutoMovieMotionHumanEntryState.ISupport | undefined,
  planted: boolean,
): asserts seat is IAutoMovieMotionHumanEntryState.ISupport {
  if (kind !== "seated" || seat === undefined || !planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: kind,
      reason:
        "heel bouncing requires a seated entry with both soles on the same floor",
      fix: "sit with both feet flat on the floor first",
    });
}
