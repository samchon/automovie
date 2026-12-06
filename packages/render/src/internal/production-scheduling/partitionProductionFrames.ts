import { AutoMovieEngineText } from "@automovie/engine";
import type { IAutoMovieProductionRenderFrame } from "@automovie/interface";

import { validDigest } from "../production-admission/validDigest";
import type { IProductionRangePartition } from "./IProductionRangePartition";
import type { IProductionRangeSource } from "./IProductionRangeSource";
import type { IProductionRenderRange } from "./IProductionRenderRange";

/**
 * Split the output frames into consecutive ranges of at most `chunkFrames` and
 * attach the code-unit-sorted source digest of every shot each range shows,
 * throwing for a shot without a valid digest.
 *
 * Every range but the last holds exactly `chunkFrames` frames; a shot shown on
 * any layer of any frame of a range, at any weight, is one of its sources.
 */
export function partitionProductionFrames(
  frames: IAutoMovieProductionRenderFrame[],
  props: IProductionRangePartition,
): IProductionRenderRange[] {
  const ranges: IProductionRenderRange[] = [];
  for (
    let frameStart: number = 0;
    frameStart < frames.length;
    frameStart += props.chunkFrames
  ) {
    const frameEndExclusive: number = Math.min(
      frameStart + props.chunkFrames,
      frames.length,
    );
    const range: IAutoMovieProductionRenderFrame[] = frames.slice(
      frameStart,
      frameEndExclusive,
    );
    const shots: Set<string> = new Set();
    for (const frame of range)
      for (const layer of frame.layers) shots.add(layer.shot);
    ranges.push({
      frameStart,
      frameEndExclusive,
      frames: range,
      sources: [...shots]
        .sort(AutoMovieEngineText.compareCodeUnits)
        .map((shot: string): IProductionRangeSource => {
          const digest: string | undefined = props.sourceFingerprints[shot];
          if (digest === undefined || validDigest(digest) === false)
            throw new Error(
              `Render range references shot "${shot}" without one current builder-owned source fingerprint.`,
            );
          return { shot, digest };
        }),
    });
  }
  return ranges;
}
