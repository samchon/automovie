import { AutoMovieGeometryMetaball } from "@automovie/geometry";
import type {
  IAutoMovieMetaball,
  AutoMovieVector3Tuple as Point,
} from "@automovie/interface";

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
  const field: AutoMovieGeometryMetaball.IPrepared = AutoMovieGeometryMetaball.prepare(
    model,
  );
  const values: number[] = [];
  const surfaces: AutoMovieGeometryMetaball.ISample[] = [];
  for (const { centroid, normal, inside, outside, alignment } of samples) {
    const s: AutoMovieGeometryMetaball.ISample = field.sample(centroid);
    const n: Point = s.normal ?? [0, 0, 0];
    surfaces.push(s);
    values.push(
      s.density - 1,
      Math.min(0, field.density(inside) - 1),
      Math.max(0, field.density(outside) - 1),
      alignment * (n[0] - normal[0]),
      alignment * (n[1] - normal[1]),
      alignment * (n[2] - normal[2]),
    );
  }
  return { values, surfaces };
}
