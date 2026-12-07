import type { IAutoMovieMotionHumanRide } from "@automovie/interface";

import { prepareHumanEquestrianRhythmPhase } from "../prepareHumanEquestrianRhythmPhase";
import { prepareHumanEquestrianRhythmStride } from "../prepareHumanEquestrianRhythmStride";
import type { Context } from "./Context";
import type { IStrideWindow } from "./IStrideWindow";
import { refuse } from "./refuse";
import { times } from "./times";

/**
 * Admit ordered stride windows that can share one endpoint without overlap.
 */
export function strideWindows(
  context: Context,
  input: IAutoMovieMotionHumanRide.IEquestrianStrides | undefined,
  end: number,
): readonly IStrideWindow[] {
  if (input === undefined) return [];
  const entries: readonly IAutoMovieMotionHumanRide.IEquestrianStride[] =
    input.type === "track" ? [input] : input.tracks;
  if (entries.length === 0)
    refuse(
      "equestrian.stride",
      input,
      "the stride sequence is empty",
      "supply at least one actual touchdown track",
    );
  const result: IStrideWindow[] = entries
    .map(
      (entry: IAutoMovieMotionHumanRide.IEquestrianStride): IStrideWindow => {
        const track: readonly number[] = times(context, entry.cue);
        if (
          track.length < 2 ||
          track[0]! >= end ||
          track[track.length - 1]! <= 0
        )
          refuse(
            "equestrian.stride.cue",
            entry.cue,
            "no consecutive touchdowns enclose any part of the ride",
            "provide successive touchdowns from the same hoof or diagonal",
          );
        return {
          ...entry,
          times: track,
          phaseAt: prepareHumanEquestrianRhythmPhase(track),
          rock: prepareHumanEquestrianRhythmStride(entry.gait, entry.lead),
        };
      },
    )
    .sort(
      (left: IStrideWindow, right: IStrideWindow): number =>
        left.times[0]! - right.times[0]!,
    );
  for (let index: number = 1; index < result.length; index++) {
    const previous: IStrideWindow = result[index - 1]!;
    const current: IStrideWindow = result[index]!;
    if (current.times[0]! < previous.times[previous.times.length - 1]!)
      refuse(
        "equestrian.stride",
        current.cue,
        "actual touchdown windows overlap",
        "end the first hoof track before starting the next gait or lead track",
      );
  }
  return result;
}
