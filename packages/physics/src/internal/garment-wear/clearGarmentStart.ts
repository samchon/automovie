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
        // Hierarchically subdivide the triangle, pruning any sub-triangle whose
        // centroid distance exceeds gap + its circumradius.
        let deepest: { out: GarmentPoint; by: number; weights: [number, number, number] } | undefined;
        const maxEdge: number = Math.max(span(a, b), span(b, c), span(c, a));
        const limit: number = SPLIT * gap;
        const maxDepth: number = maxEdge > limit
          ? Math.min(MAX_SUBDIV_DEPTH, Math.ceil(AutoMovieGeometryMath.log(maxEdge / limit) / Math.LN2))
          : 0;
        const checkSubTriangle = (
          w0a: number,
          w0b: number,
          w0c: number,
          w1a: number,
          w1b: number,
          w1c: number,
          w2a: number,
          w2b: number,
          w2c: number,
          depth: number,
        ): void => {
          const wa: number = (w0a + w1a + w2a) / 3;
          const wb: number = (w0b + w1b + w2b) / 3;
          const wc: number = (w0c + w1c + w2c) / 3;
          const mx: number = wa * a[0] + wb * b[0] + wc * c[0];
          const my: number = wa * a[1] + wb * b[1] + wc * c[1];
          const mz: number = wa * a[2] + wb * b[2] + wc * c[2];
          const reading = nearest([mx, my, mz]);
          if (reading.gap < gap) {
            const by: number = gap + gap * SPARE - reading.gap;
            if (by > (deepest?.by ?? 0))
              deepest = { out: reading.out, by, weights: [wa, wb, wc] };
          }
          if (depth >= maxDepth) return;
          const p0x: number = w0a * a[0] + w0b * b[0] + w0c * c[0];
          const p0y: number = w0a * a[1] + w0b * b[1] + w0c * c[1];
          const p0z: number = w0a * a[2] + w0b * b[2] + w0c * c[2];
          const p1x: number = w1a * a[0] + w1b * b[0] + w1c * c[0];
          const p1y: number = w1a * a[1] + w1b * b[1] + w1c * c[1];
          const p1z: number = w1a * a[2] + w1b * b[2] + w1c * c[2];
          const p2x: number = w2a * a[0] + w2b * b[0] + w2c * c[0];
          const p2y: number = w2a * a[1] + w2b * b[1] + w2c * c[1];
          const p2z: number = w2a * a[2] + w2b * b[2] + w2c * c[2];
          const r0: number = AutoMovieGeometryMath.hypot(p0x - mx, p0y - my, p0z - mz);
          const r1: number = AutoMovieGeometryMath.hypot(p1x - mx, p1y - my, p1z - mz);
          const r2: number = AutoMovieGeometryMath.hypot(p2x - mx, p2y - my, p2z - mz);
          if (reading.gap >= gap + Math.max(r0, r1, r2)) return;
          const m01a: number = (w0a + w1a) * 0.5;
          const m01b: number = (w0b + w1b) * 0.5;
          const m01c: number = (w0c + w1c) * 0.5;
          const m12a: number = (w1a + w2a) * 0.5;
          const m12b: number = (w1b + w2b) * 0.5;
          const m12c: number = (w1c + w2c) * 0.5;
          const m20a: number = (w2a + w0a) * 0.5;
          const m20b: number = (w2b + w0b) * 0.5;
          const m20c: number = (w2c + w0c) * 0.5;
          const next: number = depth + 1;
          checkSubTriangle(w0a, w0b, w0c, m01a, m01b, m01c, m20a, m20b, m20c, next);
          checkSubTriangle(m01a, m01b, m01c, w1a, w1b, w1c, m12a, m12b, m12c, next);
          checkSubTriangle(m20a, m20b, m20c, m12a, m12b, m12c, w2a, w2b, w2c, next);
          checkSubTriangle(m01a, m01b, m01c, m12a, m12b, m12c, m20a, m20b, m20c, next);
        };
        checkSubTriangle(1, 0, 0, 0, 1, 0, 0, 0, 1, 0);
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

/** Maximum hierarchical subdivision depth per face. */
const MAX_SUBDIV_DEPTH: number = 6;

function span(a: GarmentPoint, b: GarmentPoint): number {
  return AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function move(a: GarmentPoint, way: GarmentPoint, by: number): GarmentPoint {
  return [a[0] + by * way[0], a[1] + by * way[1], a[2] + by * way[2]];
}
