import type {
  IAutoMovieBeatCaption,
  IAutoMovieCaptionEntry,
  IAutoMovieCaptionSidecar,
  IAutoMovieCompilerFilm,
  IAutoMoviePlanCaptionSidecarProps,
} from "@automovie/interface";

import { productionSchedule } from "../production-scheduling/productionSchedule";
import { shotBeat } from "../production-scheduling/shotBeat";
import { shownSource } from "../production-scheduling/shownSource";
import { buildBeatCaptions } from "./buildBeatCaptions";

/**
 * Plan one caption entry per continuous beat span on the output frame grid.
 *
 * Give transition frames to the dominant shot. Keep missing captions null.
 */
export function planCaptionSidecar(
  props: IAutoMoviePlanCaptionSidecarProps,
  readSchedule: typeof productionSchedule = productionSchedule,
): IAutoMovieCaptionSidecar {
  const { value: schedule, warnings } = readSchedule(props.production);
  const fps: number = schedule.rate.numerator / schedule.rate.denominator;
  const captions: Map<string, IAutoMovieBeatCaption> = buildBeatCaptions(
    props.script,
  );
  const entries: IAutoMovieCaptionEntry[] = [];
  schedule.frames.forEach((sample: IAutoMovieCompilerFilm.IFrame): void => {
    const frame: number = sample.index;
    const source: IAutoMovieCompilerFilm.ISource | null = shownSource(sample);
    // A beat may itself be called like a computed shot, so its own id wins.
    const beat: string | null =
      source === null
        ? null
        : captions.has(source.shotId)
          ? source.shotId
          : shotBeat(source.shotId);
    const last: IAutoMovieCaptionEntry | undefined =
      entries[entries.length - 1];
    if (last !== undefined && last.beat === beat) {
      last.frameEnd = frame + 1;
      return;
    }
    const authored: IAutoMovieBeatCaption | undefined = beat === null ? undefined : captions.get(beat);
    entries.push({
      frameStart: frame,
      frameEnd: frame + 1,
      beat,
      caption: authored?.caption ?? null,
      slug: authored?.slug ?? null,
    });
  });
  return {
    target: props.production.sequenceId,
    fps,
    frameCount: schedule.frames.length,
    ...(warnings?.length && { scheduleFindings: warnings }),
    entries,
  };
}
