import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanGloveMaterialKey } from "../../glove-fit/IHumanGloveMaterialKey";
import { refuse } from "./refuse";
import type { IGloveInterval } from "./IGloveInterval";
import type { IBodyEnvelope } from "./IBodyEnvelope";

/** Each moving face stays in the box of its two endpoint triangles. */
export function prepareGloveFaces(
  indices: readonly number[],
  samples: readonly IHumanGloveMaterialKey[],
  firstCuff: number,
  offset: number,
): IGloveInterval[] {
  return samples.map(({ time, points }, index): IGloveInterval => {
    const previous: readonly IAutoMovieVector3[] = samples[Math.max(0, index - 1)]!.points;
    const faces: IBodyEnvelope[] = [];
    for (let face: number = 0; face < indices.length; face += 3) {
      const vertices: IAutoMovieVector3[] = indices.slice(face, face + 3).flatMap(
        (particle: number): IAutoMovieVector3[] => [previous[particle]!, points[particle]!],
      );
      const minZ: number = Math.min(...vertices.map(({ z }): number => z));
      if (minZ < firstCuff - AutoMovieEngineFilmTolerance.SITE)
        refuse("opening", offset + time, "the fabric folds behind the cuff into the approach");
      faces.push({
        minX: Math.min(...vertices.map(({ x }): number => x)),
        maxX: Math.max(...vertices.map(({ x }): number => x)),
        minY: Math.min(...vertices.map(({ y }): number => y)),
        maxY: Math.max(...vertices.map(({ y }): number => y)),
        near: minZ,
        depth: Math.max(...vertices.map(({ z }): number => z)),
      });
    }
    return { time, faces };
  });
}
