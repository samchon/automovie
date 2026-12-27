import type {
  IAutoMovieCompilerFilm,
  IAutoMovieSequenceRenderFrame,
} from "@automovie/interface";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { framePath } from "../capture-guides/framePath";

/** Manifest order is incoming first, independent of which layer dominates. */
export function frameSamples(
  schedule: IAutoMovieCompilerFilm.ISchedule,
  files: IAutoMovieRenderFrameSequence,
): IAutoMovieSequenceRenderFrame[] {
  return schedule.frames.map((frame): IAutoMovieSequenceRenderFrame => {
    const address: IAutoMovieSequenceRenderFrame.IFrame = {
      index: frame.index,
      timeSeconds: frame.productionSecond,
      path: framePath(files, frame.index),
    };
    const incoming: IAutoMovieCompilerFilm.ISource | undefined = frame.sources.at(-1);
    if (incoming === undefined)
      return { ...address, shot: null, shotTimeSeconds: null, blend: null };
    const weights = frame.weights;
    const slots = weights && new Map<string, number>();
    if (slots) for (const [index, entry] of frame.entries.entries())
      if (!slots.has(entry)) slots.set(entry, index);
    return {
      ...address,
      shot: incoming.shotId,
      shotTimeSeconds: incoming.shotSecond,
      blend: frame.transition === null ? null : {
        shot: frame.sources[0]!.shotId,
        shotTimeSeconds: frame.sources[0]!.shotSecond,
        alpha: frame.transition.progress,
        kind: frame.transition.kind,
      },
      ...(weights === undefined || !slots ? {} : {
        layers: frame.sources.map((
          { entryId, shotId, shotSecond },
        ): IAutoMovieSequenceRenderFrame.ILayer => ({
          shot: shotId, shotTimeSeconds: shotSecond, weight: weights[slots.get(entryId)!]!,
        })),
      }),
    };
  });
}
