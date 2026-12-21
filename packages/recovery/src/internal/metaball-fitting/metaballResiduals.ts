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
  const count: number = samples.length;
  const values: number[] = new Array<number>(6 * count);
  const surfaces: AutoMovieGeometryMetaball.ISample[] = new Array<AutoMovieGeometryMetaball.ISample>(count);
  for (let i: number = 0; i < count; ++i) {
    const { centroid, normal, inside, outside, alignment }: IMetaballProbe =
      samples[i]!;
    const s: AutoMovieGeometryMetaball.ISample = field.sample(centroid);
    const n: Point = s.normal ?? [0, 0, 0];
    surfaces[i] = s;
    const base: number = 6 * i;
    values[base] = s.density - 1;
    values[base + 1] = Math.min(0, field.density(inside) - 1);
    values[base + 2] = Math.max(0, field.density(outside) - 1);
    values[base + 3] = alignment * (n[0] - normal[0]);
    values[base + 4] = alignment * (n[1] - normal[1]);
    values[base + 5] = alignment * (n[2] - normal[2]);
  }
  return { values, surfaces };
}
