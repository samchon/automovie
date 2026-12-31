import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMetaball } from "../contracts";

import { MILLIMETRES_PER_METRE } from "../units/MILLIMETRES_PER_METRE";
import type { IMetaballFace } from "./IMetaballFace";
import type { IMetaballSurface } from "./IMetaballSurface";

/**
 * Average two degree-two triangle quadratures of equal weight, the three
 * edge midpoints and the three permutations of (2/3, 1/6, 1/6).
 * Neither samples a fitting centroid. The maximum covers samples only.
 */
export function measureMetaballDeviation(
  source: Pick<IMetaballSurface, "area" | "faces"> | undefined,
  target: Pick<IMetaballSurface, "distance"> | undefined,
  toleranceMm: number,
): IAutoMovieRecoveryMetaball.IDeviation | null {
  if (!source) return null;
  const areaMm2: number = source.area * 1e6;
  if (!target)
    return { rmsMm: null, p95Mm: null, maximumMm: null, areaMm2, uncoveredMm2: areaMm2 };
  // One stable ordering of sample ordinals preserves ties and the order of
  // weighted additions without allocating a [distance, weight] pair per probe.
  const surface: Pick<IMetaballSurface, "distance"> = target;
  const faceCount: number = source.faces.length;
  const distances: Float64Array = new Float64Array(6 * faceCount);
  const order: Uint32Array = new Uint32Array(distances.length);
  const weights: Float64Array = new Float64Array(faceCount);
  const point: AutoMovieVector3Tuple = [0, 0, 0];
  let squared: number = 0;
  let uncoveredMm2: number = 0;
  let index: number = 0;
  for (let i: number = 0; i < faceCount; ++i) {
    const { a, b, c, area, centroid }: IMetaballFace = source.faces[i]!;
    const weight: number = area * 1e6 / 6;
    weights[i] = weight;
    const x: number = centroid[0] * 0.5;
    const y: number = centroid[1] * 0.5;
    const z: number = centroid[2] * 0.5;
    const u: number = centroid[0] * 1.5;
    const v: number = centroid[1] * 1.5;
    const w: number = centroid[2] * 1.5;
    for (let j: number = 0; j < 3; ++j) {
      const vertex: AutoMovieVector3Tuple = j === 0 ? a : j === 1 ? b : c;
      const dx: number = vertex[0] * 0.5;
      const dy: number = vertex[1] * 0.5;
      const dz: number = vertex[2] * 0.5;
      point[0] = x + dx;
      point[1] = y + dy;
      point[2] = z + dz;
      const mm0: number = MILLIMETRES_PER_METRE * surface.distance(point);
      distances[index] = mm0;
      order[index] = index;
      ++index;
      squared += weight * mm0 * mm0;
      if (mm0 > toleranceMm) uncoveredMm2 += weight;
      point[0] = u - dx;
      point[1] = v - dy;
      point[2] = w - dz;
      const mm1: number = MILLIMETRES_PER_METRE * surface.distance(point);
      distances[index] = mm1;
      order[index] = index;
      ++index;
      squared += weight * mm1 * mm1;
      if (mm1 > toleranceMm) uncoveredMm2 += weight;
    }
  }
  order.sort((a: number, b: number): number => distances[a]! - distances[b]!);
  let cumulative: number = 0;
  let p95Mm: number = 0;
  for (const ordinal of order) {
    cumulative += weights[Math.floor(ordinal / 6)]!;
    p95Mm = distances[ordinal]!;
    if (cumulative >= 0.95 * areaMm2) break;
  }
  return {
    rmsMm: Math.sqrt(squared / areaMm2),
    p95Mm,
    maximumMm: distances[order[order.length - 1]!]!,
    areaMm2,
    uncoveredMm2: Math.min(areaMm2, uncoveredMm2),
  };
}
