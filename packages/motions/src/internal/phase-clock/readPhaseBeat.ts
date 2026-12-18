import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPhasesBeat,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IPhaseBeatTimes } from "./IPhaseBeatTimes";

/** The action second a phase ends at when it ends at a beat or ahead of one. */
export function readPhaseBeat(
  axis: string,
  beat: IAutoMovieMotionHumanPhasesBeat,
  read: IPhaseBeatTimes,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  if (!Number.isInteger(beat.index) || beat.index < 0 || beat.index > beat.count)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${axis}.index`,
      value: beat.index,
      feasible: { kind: "range", minimum: 0, maximum: beat.count, unit: "beat" },
      reason: `the action takes ${beat.count} beats, which have no beat ${beat.index}`,
      fix: "name a beat from zero, or the count for the interval after the last one",
    });
  const times: ReturnType<IPhaseBeatTimes> = read(beat.source, beat.count);
  if (!times.success) return { ...times, value: null };
  const beats: readonly number[] = times.value;
  const last: number = beats[beat.count - 1]!;
  // A lone beat has no interval to repeat, so its closing one is stated.
  const closing: number | undefined =
    beat.count > 1
      ? last - beats[beat.count - 2]!
      : beat.closing === undefined
        ? undefined
        : 60 / beat.closing;
  const time: number | undefined =
    beat.index < beat.count
      ? beats[beat.index]
      : closing === undefined
        ? undefined
        : last + closing;
  if (time === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${axis}.closing`,
      value: beat.closing,
      reason: "a lone beat is followed by no interval the phase could last",
      fix: "state the beats per minute of the closing interval",
    });
  const previous: number = beat.index === 0 ? 0 : beats[beat.index - 1]!;
  return { ...times, value: time - (beat.lead ?? 0) * (time - previous) };
}
