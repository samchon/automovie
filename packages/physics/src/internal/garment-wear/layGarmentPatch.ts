import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentWrap } from "./IGarmentWrap";
import { measureGarmentNormals } from "./measureGarmentNormals";
import { standGarment } from "./standGarment";

/**
 * Lay the pieces of an outer layer, such as a pocket, on the wrapped trunk.
 *
 * Each point is read from the finished front at the same place of the pattern and
 * moved off it along the normal.
 *
 * @reference Humanoit 0.2 (MIT), `src/clothing/night/checkShirt.js`, `placket`, the grid
 *   `pocket`.
 */
export function layGarmentPatch(
  { topology, placements, points }: IGarmentWrap,
): void {
  const { flat, panels, indices } = topology;
  const on = (draw: number) => placements[panels[draw]!]!;
  const patches: number[] = [...flat.keys()].filter(
    (i) => !points[i] && on(i).around === "trunk" && on(i).layer,
  );
  if (!patches.length) return;
  const flats: GarmentPoint[] = flat.map(({ x, y }, i) =>
    standGarment(on(i), x, y),
  );
  const { normals } = measureGarmentNormals(topology, points);
  const faces: number[][] = [];
  for (let f: number = 0; f < indices.length; f += 3)
    if (on(indices[f]!).around === "trunk" && !on(indices[f]!).layer)
      faces.push(indices.slice(f, f + 3));
  for (const i of patches) {
    const [x, y, z] = flats[i]!;
    // Among the faces on this side of the body, the one that holds the place, or the nearest.
    let best: { least: number; face: number[]; weights: number[] } | undefined;
    for (const face of faces) {
      const [a, b, c] = face.map(
        (k) => flats[k]!,
      ) as [GarmentPoint, GarmentPoint, GarmentPoint];
      if (a[2] > 0 !== z > 0) continue;
      const area: number = (b[0] -
        a[0]) * (c[1] -
        a[1]) -
        (b[1] -
        a[1]) * (c[0] -
        a[0]);
      const v: number = ((x -
        a[0]) * (c[1] -
        a[1]) -
        (y -
        a[1]) * (c[0] -
        a[0])) /
        area;
      const w: number = ((b[0] -
        a[0]) * (y -
        a[1]) -
        (b[1] -
        a[1]) * (x -
        a[0])) /
        area;
      const weights: number[] = [1 - v - w, v, w];
      const least: number = Math.min(...weights);
      if (!best || least > best.least) best = { least, face, weights };
      if (least >= 0) break;
    }
    const { face, weights } = best!;
    points[i] = [0, 1, 2].map((k) => face.reduce((sum, draw, j) =>
      sum + weights[j]! * (points[draw]![k]! + LAYER * normals[draw]![k]!), 0)) as unknown as GarmentPoint;
  }
}

/** Metres between two cloths that start on each other, the source's 2.5 mm per `layer`. */
const LAYER: number = 0.0025;
