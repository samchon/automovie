import { AutoMovieCoreSolidVector as V } from "@automovie/core";
import type {
  AutoMovieVector3Tuple as Point,
  IAutoMovieRecoveryMetaball as Artifact,
} from "@automovie/interface";

import type { IMetaballSurface } from "./IMetaballSurface";

/**
 * Average two degree-two triangle quadratures of equal weight, the three
 * edge midpoints and the three permutations of (2/3, 1/6, 1/6).
 * Neither samples a fitting centroid. The maximum covers samples only.
 */
export function measureMetaballDeviation(
  source: IMetaballSurface | undefined,
  target: IMetaballSurface | undefined,
  toleranceMm: number,
): Artifact.IDeviation | null {
  if (!source) return null;
  const areaMm2: number = source.area * 1e6;
  if (!target) return { rmsMm: null, p95Mm: null, maximumMm: null, areaMm2, uncoveredMm2: areaMm2 };
  const distances: [number, number][] = [];
  let squared: number = 0;
  let uncoveredMm2: number = 0;
  for (const { a, b, c, area, centroid } of source.faces) {
    const weight: number = area * 1e6 / 6;
    const interior: Point = V.scale(centroid, 0.5);
    const opposite: Point = V.scale(centroid, 1.5);
    for (const v of [a, b, c]) {
      const half: Point = V.scale(v, 0.5);
      for (const p of [V.add(interior, half), V.sub(opposite, half)]) {
        const mm: number = 1000 * target.distance(p);
        distances.push([mm, weight]);
        squared += weight * mm * mm;
        if (mm > toleranceMm) uncoveredMm2 += weight;
      }
    }
  }
  distances.sort((a, b) => a[0] - b[0]);
  let cumulative: number = 0;
  let p95Mm: number = 0;
  for (const [mm, weight] of distances) {
    cumulative += weight;
    p95Mm = mm;
    if (cumulative >= 0.95 * areaMm2) break;
  }
  return { rmsMm: Math.sqrt(squared / areaMm2), p95Mm, maximumMm: distances[distances.length - 1]![0],
    areaMm2, uncoveredMm2: Math.min(areaMm2, uncoveredMm2) };
}
