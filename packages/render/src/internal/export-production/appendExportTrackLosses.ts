import type {
  AutoMovieExportFeature,
  IAutoMovieCameraIntent,
  IAutoMovieExportOutcome,
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
  IAutoMovieSurfaceGraphicLayer,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";

/**
 * Report only omitted tracks visible in the requested frames. Locate the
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
  function visible(from: number, to: number = Infinity): boolean {
    let low: number = start;
    let high: number = end;
    while (low < high) {
      const middle: number = low + Math.floor((high - low) / 2);
      if (second(middle) < from) low = middle + 1;
      else high = middle;
    }
    return low < end && second(low) < to;
  }
  function omit(feature: AutoMovieExportFeature, path: string[]): void {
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
  if (tracks.cameraIntent?.length) {
    // Core chooses the latest started intent with the first author winning
    // equal starts. Index the intervals once without changing the pinned shot.
    const intents: IAutoMovieCameraIntent[] = tracks.cameraIntent.slice().sort(
      (a: IAutoMovieCameraIntent, b: IAutoMovieCameraIntent): number => a.start - b.start,
    );
    for (let i: number = 0; i < intents.length;) {
      const intent: IAutoMovieCameraIntent = intents[i]!;
      do {
        ++i;
      } while (intents[i]?.start === intent.start);
      if ((intent.focus !== null ||
        intent.fNumber !== undefined ||
        intent.focusPull !== undefined)
        && visible(intent.start, intents[i]?.start)) {
        omit("focus", ["cameraIntent", "focus"]);
        break;
      }
    }
  }
  for (const track of tracks.surfaceGraphics ?? []) {
    const path: string[] = ["placement", track.node, "surface", track.surface];
    let graphic: boolean = false;
    let text: boolean = false;
    for (const [index, key] of track.keys.entries()) {
      if (key.graphic.background === null && !key.graphic.layers.length)
        continue;
      if (!visible(key.time, track.keys[index + 1]?.time)) continue;
      graphic = true;
      if (
        key.graphic.layers.some(
        (layer: IAutoMovieSurfaceGraphicLayer): boolean => layer.kind === "text",
      )
      ) {
        text = true;
        break;
      }
    }
    if (graphic) omit("graphics", [...path, "graphics"]);
    if (text) omit("text", [...path, "text"]);
  }
  for (const track of tracks.practicalSurfaces ?? [])
    if (track.keys.length && visible(track.keys[0]!.time))
      omit("material", ["placement", track.node, "part", track.part, "material"]);
  for (const cue of tracks.flames ?? [])
    if (!cue.on || visible(cue.on.start, cue.on.end))
      omit("flames", ["flame", cue.id]);
  for (const cue of tracks.polygonBodyCues ?? [])
    if (visible(cue.at))
      omit("animation", ["placement", cue.subject, "branch", cue.bone]);
  for (const cue of tracks.footfalls ?? [])
    if (cue.time >= second(start) && cue.time < second(end))
      omit("audio", ["footfall", cue.id]);
}
