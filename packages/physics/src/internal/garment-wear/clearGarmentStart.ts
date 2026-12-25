import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { GarmentPoint } from "./GarmentPoint";
import type { prepareGarmentDistance } from "./prepareGarmentDistance";

/**
 * Move the points that lie in a body, or too close to it, straight out of it.
 *
 * A start by convex sections misses hollows such as the armhole, so each vertex takes
 * up to six such moves before the cloth is held or solved. The points inside a face
 * are moved off as well, and a corner takes its share of the move by its weight at
 * the point.
 *
 * @param points Points to move in place, null for those that stay.
 * @param faces Triples of points that span the cloth.
 * @param surfaces The body, then the garments worn on it, the innermost first.
 * @param gap Metres to keep off each.
 * @param only Points that moved since they were last clear, by default all.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): moving cloth points
 *   clear of supporting surfaces (extended here to face interiors as well)
 */
export function clearGarmentStart(
  points: (GarmentPoint | null)[],
  faces: readonly number[],
  surfaces: readonly ReturnType<typeof prepareGarmentDistance>[],
  gap: number,
  only?: ReadonlySet<number>,
): void {
  const fresh: Set<number> | null = only ? new Set(only) : null;
  for (const nearest of surfaces) {
    /** The way out and how far it leads, or null for a point clear of the surface. */
    const leave = (
      point: GarmentPoint,
    ): { out: GarmentPoint; by: number } | null => {
      const { gap: found, out } = nearest(point);
      return found >= gap
        ? null
        : { out, by: gap + gap * SPARE - found };
    };
    for (const [i, start] of points.entries()) {
      if (fresh && !fresh.has(i)) continue;
      let point: GarmentPoint | null = start;
      for (let pass: number = 0; point && pass < PASSES; ++pass) {
        const way = leave(point);
        if (!way) break;
        point = move(point, way.out, way.by);
      }
      points[i] = point;
    }
    let moving: Set<number> | null = fresh;
    for (let round: number = 0; round < ROUNDS && moving?.size !== 0; ++round) {
      const moved: Set<number> = new Set();
      for (let f: number = 0; f < faces.length; f += 3) {
        const corners: number[] = faces.slice(f, f + 3);
        if (moving && !corners.some((i) => moving!.has(i))) continue;
        const [a, b, c] = corners.map((i) => points[i]);
        if (!a || !b || !c) continue;
        // No point of a face lies farther from its middle than a corner does.
        const middle: GarmentPoint = [
          (a[0] + b[0] + c[0]) / 3,
          (a[1] + b[1] + c[1]) / 3,
          (a[2] + b[2] + c[2]) / 3,
        ];
        if (
          nearest(middle).gap >=
          gap + Math.max(span(a, middle), span(b, middle), span(c, middle))
        )
          continue;
        let deepest: { out: GarmentPoint; by: number; weights: number[] } | undefined;
        const split: number = Math.ceil(
          Math.max(span(a, b), span(b, c), span(c, a)) / (SPLIT * gap),
        );
        for (let u: number = 0; u <= split; ++u)
          for (let v: number = 0; v <= split - u; ++v) {
            const weights: number[] = [
              u / split,
              v / split,
              1 - (u + v) / split,
            ];
            const way = leave([0, 1, 2].map((k) =>
              weights[0]! * a[k]! + weights[1]! * b[k]! + weights[2]! * c[k]!) as unknown as GarmentPoint);
            if (way && way.by > (deepest?.by ??
              0))
              deepest = { ...way, weights };
          }
        if (!deepest) continue;
        const { out, by, weights } = deepest;
        const square: number = weights.reduce((sum, w) => sum + w * w, 0);
        for (const [k, i] of corners.entries()) {
          if (!weights[k]) continue;
          points[i] = move(points[i]!, out, by * weights[k]! / square);
          moved.add(i);
          fresh?.add(i);
        }
      }
      moving = moved;
    }
  }
}
/**
 * Share of the gap by which a point is moved farther than the gap asks, so that the rounding of
 * the next reading does not find it short again. A guess.
 */
const SPARE: number = 1 / 80;
/** Most moves of one point. */
const PASSES: number = 6;
/** Most rounds over the faces. Each moves a face by the one point that lies deepest. */
const ROUNDS: number = 40;

/** Distance between the points that are checked on a face, in gaps that they keep. A guess. */
const SPLIT: number = 4;

function span(a: GarmentPoint, b: GarmentPoint): number {
  return AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function move(a: GarmentPoint, way: GarmentPoint, by: number): GarmentPoint {
  return [a[0] + by * way[0], a[1] + by * way[1], a[2] + by * way[2]];
}
