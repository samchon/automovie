import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionSampling,
} from "@automovie/core";
import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import type { IHumanSubmovementSpan } from "./IHumanSubmovementSpan";

/**
 * A movement from its submovements laid end to end, each scaled into the
 * movement's duration.
 */
export function humanSubmovement(
  parts: readonly IHumanSubmovementSpan[],
  uses: readonly IAutoMovieMotionHumanVariation.IUse[],
): IAutoMovieMotionHumanVariation.IMovement {
  const total: number = parts.reduce(
    (sum: number, p: IHumanSubmovementSpan): number => sum + p.duration,
    0,
  );
  const last: number = parts.length - 1;
  const ends: readonly number[] = parts.reduce(
    (ends: readonly number[], p: IHumanSubmovementSpan): readonly number[] => [
      ...ends,
      (ends.at(-1) ?? 0) + p.duration / total,
    ],
    [],
  );
  const strokes: IAutoMovieMotionHumanVariation.IStroke[] = parts.map(
    (
      p: IHumanSubmovementSpan,
      i: number,
    ): IAutoMovieMotionHumanVariation.IStroke => ({
      start: i === 0 ? 0 : ends[i - 1]!,
      end: i === last ? 1 : ends[i]!,
      amplitude: p.amplitude,
    }),
  );
  // What the submovements before each one cover.
  const before: readonly number[] = strokes.reduce(
    (
      sums: readonly number[],
      s: IAutoMovieMotionHumanVariation.IStroke,
    ): readonly number[] => [...sums, sums.at(-1)! + s.amplitude],
    [0],
  );
  function startAt(index: number): number {
    return strokes[index]!.start;
  }
  const firstAfter: (ratio: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(strokes.length, startAt);
  const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return {
    strokes,
    ratio: (ratio: number): number => {
      const i: number = Math.max(0, firstAfter(ratio) - 1);
      const { start, end, amplitude } = strokes[i]!;
      return (
        before[i]! +
        amplitude *
          (end > start
            ? share((ratio - start) / (end - start))
            : ratio >= start
              ? 1
              : 0)
      );
    },
    uses,
  };
}
