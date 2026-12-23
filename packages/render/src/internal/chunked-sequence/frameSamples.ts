import type { IAutoMovieCompilerFilm, IAutoMovieSequenceRenderFrame } from "@automovie/interface";

import { frameName } from "../capture-guides/frameName";

/** Manifest order is incoming first, independent of which layer dominates. */
export function frameSamples(
  schedule: IAutoMovieCompilerFilm.ISchedule,
  frameDir: string,
): IAutoMovieSequenceRenderFrame[] {
  return schedule.frames.map((frame): IAutoMovieSequenceRenderFrame => {
    const address: IAutoMovieSequenceRenderFrame.IFrame = {
      index: frame.index,
      timeSeconds: frame.productionSecond,
      path: `${frameDir}/${frameName(frame.index)}`,
    };
    const incoming: IAutoMovieCompilerFilm.ISource | undefined = frame.sources.at(-1);
    if (incoming === undefined)
      return { ...address, shot: null, shotTimeSeconds: null, blend: null };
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
      ...(frame.weights === undefined ? {} : {
        layers: frame.sources.map(({ entryId, shotId, shotSecond }): IAutoMovieSequenceRenderFrame.ILayer => ({
          shot: shotId, shotTimeSeconds: shotSecond, weight: frame.weights![frame.entries.indexOf(entryId)]!,
        })),
      }),
    };
  });
}
