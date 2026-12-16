import type {
  IAutoMovieExportOutcome,
  IAutoMovieExportProduction,
  IAutoMovieExportSource,
  IAutoMovieProductionFrameRate,
  IAutoMovieScene,
} from "@automovie/interface";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";

/** Carry continuity through omitted prefixes, never evaluating an omitted suffix. */
export function captureExportProduction<State>(
  request: IAutoMovieExportProduction,
  pin: AutoMovieRenderExport.IProduction<State>["acquire"],
  entries: readonly AutoMovieRenderExport.IEntry[],
  frameRate: IAutoMovieProductionFrameRate,
  frames: number,
): IAutoMovieExportSource.IGeneration | null {
  const { evaluation, production, revision }: typeof request = request;
  const start: number = evaluation.type === "frame" ? evaluation.frame : evaluation.start;
  const end: number = evaluation.type === "frame" ? start + 1 : evaluation.end;
  const budget: number = request.limits.captureBytes;
  const lease: AutoMovieRenderExport.IPin<State> | null = pin(request);
  if (lease === null) return null;
  try {
    const segments: IAutoMovieExportSource.ISegment[] = [];
    const scenes: Set<IAutoMovieScene> = new Set();
    const clips: Set<IAutoMovieExportSource.IClip> = new Set();
    const outcomes: IAutoMovieExportOutcome[] = [];
    const { basis, metersPerUnit, captureBytes }: typeof lease = lease;
    // Return invalid capture metadata intact for Exchange's typed refusal.
    if (lease.revision === revision && basis === "right-handed-y-up" && metersPerUnit === 1
      && Number.isSafeInteger(captureBytes) && captureBytes >= 0 && captureBytes <= budget
      && start >= 0 && end <= frames && start < end) {
      let opening: State = lease.opening;
      for (const entry of entries) {
        if (entry.end > start) {
          const stage: AutoMovieRenderExport.IStage = lease.stage(entry, opening);
          scenes.add(stage.scene);
          if (stage.clip !== null) clips.add(stage.clip);
          segments.push({
            scene: stage.scene.id, start: Math.max(start, entry.origin), end: Math.min(end, entry.end),
            binding: {
              shot: entry.shot, origin: entry.origin, outputStartSeconds: entry.outputStartSeconds,
              sourceStartSeconds: entry.sourceStartSeconds,
              rate: entry.rate, camera: stage.camera, aspectRatio: stage.aspectRatio,
              clip: stage.clip?.id ?? null, topology: stage.topology,
            },
          });
          for (const outcome of stage.outcomes)
            outcomes.push({ ...outcome, source: ["shot", String(entry.origin), ...outcome.source] });
        }
        if (entry.end >= end) break;
        opening = lease.advance(entry, opening);
      }
    }
    return {
      get revision(): string { return lease.revision; },
      basis, metersPerUnit, captureBytes,
      models: lease.models, props: lease.props, resources: lease.resources,
      morphWeights: lease.morphWeights?.bind(lease),
      scenes: Array.from(scenes), clips: Array.from(clips), outcomes,
      production: { id: production, frameRate: { ...frameRate }, frames, segments },
      release(): void { lease.release(); },
    };
  } catch (cause) {
    try {
      lease.release();
    } catch (cleanup) {
      throw new AggregateError([cause, cleanup], "Stage evaluation and lease release failed.", { cause });
    }
    throw cause;
  }
}
