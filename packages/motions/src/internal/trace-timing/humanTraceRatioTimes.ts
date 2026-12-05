import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanTraceKeySeconds } from "./admitHumanTraceKeySeconds";

/** Place authored trace beats on the action clock. */
export function humanTraceRatioTimes(
  ratios: readonly number[],
  count: number,
  start: number,
  end: number,
  stroke: string,
): readonly number[] {
  if (
    ratios.length !== count ||
    ratios[0] !== 0 ||
    ratios[ratios.length - 1] !== 1 ||
    ratios.some((ratio: number, i: number): boolean => i > 0 && !(ratio > ratios[i - 1]!))
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "ratios",
      value: ratios,
      reason: `${stroke} needs one increasing ratio per point, from 0 to 1`,
      fix: "give the relative beat times of every point, including both ends",
    });
  return admitHumanTraceKeySeconds(
    ratios.map((ratio: number): number => start + (end - start) * ratio),
    end,
  );
}
