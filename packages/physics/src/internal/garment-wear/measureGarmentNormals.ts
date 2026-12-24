import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";

/**
 * Unit outer normal of the wrapped cloth at each draw vertex, and at an edge the
 * unit direction along the cloth into it.
 *
 * @param points Place of each draw vertex, null for a piece that has none.
 */
export function measureGarmentNormals(
  { indices, particles, masses }: Pick<IAutoMovieGarmentTopology, "indices" | "particles" | "masses">,
  points: readonly (GarmentPoint | null)[],
): { normals: GarmentPoint[]; inward: GarmentPoint[] } {
  const normals: number[][] = masses.map(() => [0, 0, 0]);
  const inner: number[][] = masses.map(() => [0, 0, 0]);
  for (let f: number = 0; f < indices.length; f += 3) {
    const face: number[] = indices.slice(f, f + 3);
    const [a, b, c] = face.map((i) => points[i]);
    if (!a || !b || !c) continue;
    const u: number[] = b.map((v, k) => v - a[k]!);
    const w: number[] = c.map((v, k) => v - a[k]!);
    for (const draw of face)
      for (let k: number = 0; k < 3; ++k) {
        const [p, q] = [(k + 1) % 3, (k + 2) % 3];
        normals[particles[draw]!]![k]! += u[p]! * w[q]! - u[q]! * w[p]!;
        inner[particles[draw]!]![k]! +=
          (a[k]! +
          b[k]! +
          c[k]!) / 3 - points[draw]![k]!;
      }
  }
  const unit = (v: readonly number[]): GarmentPoint => {
    const length: number = Math.hypot(...v) || 1;
    return [v[0]! / length, v[1]! / length, v[2]! / length];
  };
  const outer: GarmentPoint[] = normals.map(unit);
  const along: GarmentPoint[] = inner.map((v, i) => {
    const n: GarmentPoint = outer[i]!;
    const off: number = v.reduce((sum, e, k) => sum + e * n[k]!, 0);
    return unit(v.map((e, k) => e - off * n[k]!));
  });
  return {
    normals: particles.map((i) => outer[i]!),
    inward: particles.map((i) => along[i]!),
  };
}
