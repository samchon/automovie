import { AutoMovieCoreMetaball } from "@automovie/core";
import type { AutoMovieVector3Tuple as Point, IAutoMovieMetaball } from "@automovie/interface";

import type { IMetaballEvaluation } from "./IMetaballEvaluation";
import type { IMetaballProbe } from "./IMetaballProbe";

/**
 * Density residual and unilateral offset violations share threshold one.
 * Scale the unit-normal difference by the local displacement fraction so
 * faceting cannot dominate position when the requested tolerance is small.
 */
export function metaballResiduals(
  model: IAutoMovieMetaball,
  samples: IMetaballProbe[],
): IMetaballEvaluation {
  const field: AutoMovieCoreMetaball.IPrepared = AutoMovieCoreMetaball.prepare(model);
  const values: number[] = [];
  const surfaces: AutoMovieCoreMetaball.ISample[] = [];
  for (const { face, inside, outside, alignment } of samples) {
    const s: AutoMovieCoreMetaball.ISample = field.sample(face.centroid);
    const n: Point = s.normal ?? [0, 0, 0];
    surfaces.push(s);
    values.push(
      s.density - 1,
      Math.min(0, field.sample(inside).density - 1),
      Math.max(0, field.sample(outside).density - 1),
      alignment * (n[0] - face.normal[0]),
      alignment * (n[1] - face.normal[1]),
      alignment * (n[2] - face.normal[2]),
    );
  }
  return { values, surfaces };
}
