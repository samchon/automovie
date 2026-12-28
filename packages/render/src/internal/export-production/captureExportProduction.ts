import type {
  IAutoMovieExportOutcome,
  IAutoMovieExportProduction,
  IAutoMovieExportSource,
  IAutoMovieProductionFrameRate,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import { statelessFilmClock } from "../compiler-services/statelessFilmClock";
import { appendExportTrackLosses } from "./appendExportTrackLosses";

/** Carry continuity through omitted prefixes, never evaluating an omitted suffix. */
export function captureExportProduction<State>(
  request: IAutoMovieExportProduction,
  pin: AutoMovieRenderExport.IProduction<State>["acquire"],
  entries: readonly AutoMovieRenderExport.IEntry[],
  frameRate: IAutoMovieProductionFrameRate,
  frames: number,
): IAutoMovieExportSource.IGeneration | null {
  const { evaluation, production, revision }: typeof request = request;
  const start: number = evaluation.type === "frame"
    ? evaluation.frame
    : evaluation.start;
  const end: number = evaluation.type === "frame" ? start + 1 : evaluation.end;
  const budget: number = request.limits.captureBytes;
  const lease: AutoMovieRenderExport.IPin<State> | null = pin(request);
  if (lease === null) return null;
  try {
    const segments: IAutoMovieExportSource.ISegment[] = [];
    const scenes: Set<IAutoMovieSceneDisplay> = new Set();
    const clips: Set<IAutoMovieExportSource.IClip> = new Set();
    const outcomes: IAutoMovieExportOutcome[] = [];
    const { basis, metersPerUnit, captureBytes }: typeof lease = lease;
    // Return invalid capture metadata intact for Exchange's typed refusal.
    if (lease.revision === revision && basis === "right-handed-y-up" && metersPerUnit === 1
      && Number.isSafeInteger(captureBytes) && captureBytes >= 0 && captureBytes <= budget
      && start >= 0 && end <= frames && start < end) {
      let opening: State = lease.opening;
      // Entries open in order, but the one before may end later than the next.
      const shown = (entry: AutoMovieRenderExport.IEntry): boolean =>
        entry.end > start && entry.origin < end;
      let left: number = entries.filter(shown).length;
      for (const entry of entries) {
        if (left === 0) break;
        if (shown(entry)) {
          --left;
          const stage: AutoMovieRenderExport.IStage = lease.stage(
            entry,
            opening,
          );
          scenes.add(stage.scene);
          if (stage.clip !== null) clips.add(stage.clip);
          const begin: number = Math.max(start, entry.origin);
          const stop: number = Math.min(end, entry.end);
          segments.push({
            scene: stage.scene.id,
            start: begin,
            end: stop,
            binding: {
              shot: entry.shot,
              origin: entry.origin,
              outputStartSeconds: entry.outputStartSeconds,
              sourceStartSeconds: entry.sourceStartSeconds,
              rate: entry.rate,
              camera: stage.camera,
              aspectRatio: stage.aspectRatio,
              ...(stage.crop === undefined ? {} : { crop: stage.crop }),
              clip: stage.clip?.id ?? null,
              topology: stage.topology,
            },
          });
          if (stage.omitted)
            appendExportTrackLosses(
              stage.omitted, entry, begin, stop,
              statelessFilmClock(), frameRate, outcomes,
            );
          for (const outcome of stage.outcomes)
            outcomes.push({ ...outcome, source: ["shot", String(entry.origin), ...outcome.source] });
        }
        if (left > 0) opening = lease.advance(entry, opening);
      }
    }
    return {
      get revision(): string {
        return lease.revision;
      },
      basis,
      metersPerUnit,
      captureBytes,
      models: lease.models,
      props: lease.props,
      resources: lease.resources,
      morphWeights: lease.morphWeights?.bind(lease),
      scenes: Array.from(scenes),
      clips: Array.from(clips),
      outcomes,
      production: {
        id: production,
        frameRate: { ...frameRate },
        frames,
        segments,
      },
      release(): void {
        lease.release();
      },
    };
  } catch (cause) {
    try {
      lease.release();
    } catch (cleanup) {
      throw new AggregateError(
        [cause, cleanup],
        "Stage evaluation and lease release failed.",
        { cause },
      );
    }
    throw cause;
  }
}
