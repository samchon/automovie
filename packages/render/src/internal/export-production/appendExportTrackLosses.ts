import type {
  AutoMovieExportFeature,
  IAutoMovieExportOutcome,
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import { SHOT_TRACKS } from "./SHOT_TRACKS";

/**
 * Report each omitted track once, and only those visible in the requested frames. Locate the
 * first displayed sample at or after a cue by comparing in source seconds.
 * Inverting the affine clock and rounding a frame index can change ownership
 * at a cut. Keep cue contents and asset identifiers out of portable files.
 */
export function appendExportTrackLosses(
  tracks: NonNullable<AutoMovieRenderExport.IStage["omitted"]>,
  entry: AutoMovieRenderExport.IEntry,
  start: number,
  end: number,
  clock: IAutoMovieFilmFrameClock,
  rate: IAutoMovieProductionFrameRate,
  outcomes: IAutoMovieExportOutcome[],
): void {
  function second(index: number): number {
    const elapsed: ReturnType<IAutoMovieFilmFrameClock["seconds"]> =
      clock.seconds(index, rate, entry.origin, entry.outputStartSeconds);
    if (!elapsed.success)
      throw new RangeError(elapsed.errors.map((finding) => finding.reason).join(" "), {
        cause: elapsed.errors,
      });
    return entry.sourceStartSeconds + entry.rate * elapsed.value;
  }
  function visible(from: number, to: number): boolean {
    if (from === to) return from >= second(start) && from < second(end);
    let low: number = start;
    let high: number = end;
    while (low < high) {
      const middle: number = low + Math.floor((high - low) / 2);
      if (second(middle) < from) low = middle + 1;
      else high = middle;
    }
    return low < end && second(low) < to;
  }
  function omit(
    feature: AutoMovieExportFeature,
    path: readonly string[],
  ): void {
    outcomes.push({
      source: ["shot", String(entry.origin), ...path],
      feature,
      status: "unsupported",
      destination: null,
      evidence: [
        {
          type: "unknown",
          metric: null,
          reason: "The selected shot omits this " + feature + " track.",
        },
      ],
    });
  }
  for (const read of Object.values(SHOT_TRACKS))
    for (const { feature, path, shown } of read(tracks))
      if (
        shown.some(([from, to]: readonly [number, number]): boolean => visible(from, to))
      )
        omit(feature, path);
}
