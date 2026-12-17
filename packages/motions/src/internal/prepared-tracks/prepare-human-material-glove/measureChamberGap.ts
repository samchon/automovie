import { AutoMovieCoreFilmTolerance } from "@automovie/core";

import type { IBodyEnvelope } from "./IBodyEnvelope";
import type { IGloveGap } from "./IGloveGap";
import type { IGloveInterval } from "./IGloveInterval";

/** Find the solid and face with the least separation for this wrist roll. */
export function measureChamberGap(
  cloth: readonly IGloveInterval[],
  body: readonly (readonly IBodyEnvelope[])[],
  offset: number,
): IGloveGap | undefined {
  let worst: IGloveGap | undefined;
  for (const [index, { time, faces }] of cloth.entries()) {
    const occupied: readonly IBodyEnvelope[] = body[index]!;
    const depth: number = Math.max(
      ...occupied.map((bounds): number => bounds.depth),
    );
    for (const [face, box] of faces.entries()) {
      if (box.near >= depth + AutoMovieCoreFilmTolerance.SITE) continue;
      for (const [shape, bounds] of occupied.entries()) {
        const gap: number = Math.max(
          box.minX - bounds.maxX,
          bounds.minX - box.maxX,
          box.minY - bounds.maxY,
          bounds.minY - box.maxY,
          box.near - bounds.depth,
          bounds.near - box.depth,
        );
        if (
          gap < AutoMovieCoreFilmTolerance.SITE &&
          (worst === undefined ||
          gap < worst.gap)
        )
          worst = { gap, face, shape, time: offset + time };
      }
    }
  }
  return worst;
}
