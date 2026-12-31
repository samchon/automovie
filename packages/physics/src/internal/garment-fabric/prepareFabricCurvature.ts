import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IFabricCurvature } from "./IFabricCurvature";
import type { IFabricSide } from "./IFabricSide";

const solve3 = AutoMovieGeometrySolidVector.solve3;

/**
 * Liang, Corotational Hinge-based Thin Plates/Shells (2025), §4.5,
 * equations 46–52 and 60–61. https://arxiv.org/abs/2502.10872
 *
 * Express the slope jump across each edge on the three quadratic basis
 * functions. Subtract the linear height along the chord before dividing
 * by each opposite point's altitude. For opposite coordinates (s,h)
 * and (t,-k) this leaves s(s-l)/(2h) + t(t-l)/(2k), s-t, (h+k)/2
 * as coefficients of tangent, mixed and normal curvature. On a free
 * edge, continue the curvature of complete stencils inside the chart
 * to the opposite point reflected through the midpoint. This recovers
 * constant curvature without prescribing any boundary particle or normal.
 * Invert once in the flat chart. Use signed dihedral angles for the
 * jumps so a rigid rotation carries no energy or moment.
 *
 * The normal curvature is not continuous across a clamped edge, while the
 * tangent and mixed ones are. So there the held part of k leaves the normal
 * coefficient, and (h+k)/2 becomes h/2 beside a wholly held neighbour.
 */
export function prepareFabricCurvature(
  sides: readonly IFabricSide[],
  face: number,
  averagedFaces: number[],
  interior: readonly IFabricCurvature[][] = [],
): IFabricCurvature[] {
  const rows: AutoMovieVector3Tuple[] = [];
  /** Metres over which the averaged operator spreads the jump of each side. A held neighbour leaves less of them. */
  const reaches: number[] = [];
  for (const { x, y, length, along, height: h, held = 0, neighbor } of sides) {
    const l: number = neighbor ? (length + neighbor.length) / 2 : length;
    const k: number = neighbor?.height ?? h;
    const s: number = along * (l / length);
    const t: number = l -
      (neighbor ? neighbor.along * (l / neighbor.length) : s);
    const a: number = s * (s - l) / (2 * h) + t * (t - l) / (2 * k);
    const b: number = s - t;
    const c: number = (h + k - held) / 2;
    reaches.push(held > 0 ? h * ((h + k - held) / (h + k)) : h);
    rows.push([
      a * x * x - b * x * y + c * y * y,
      2 * (a - c) * x * y + b * (x * x - y * y),
      a * y * y + b * x * y + c * x * x,
    ]);
  }
  const column = (i: number): AutoMovieVector3Tuple => [
    rows[0]![i]!,
    rows[1]![i]!,
    rows[2]![i]!,
  ];
  const xx = column(0);
  const xy = column(1);
  const yy = column(2);
  const weights: IFabricCurvature[] = [];
  // Bound the gain from a single angular perturbation by the sum of
  // the three conormal weights in the averaged operator. An invertible
  // but nearly cocircular patch can otherwise amplify a finite angular
  // error without bound as its six points approach a common conic.
  const gain: number = reaches.reduce((sum, reach) => sum + 1 / reach, 0);
  for (const [i, side] of sides.entries()) {
    if (side.bend === undefined && !interior.length) continue;
    const unit: AutoMovieVector3Tuple = [0, 0, 0];
    unit[i] = 1;
    const w: AutoMovieVector3Tuple | null = solve3(xx, xy, yy, unit);
    if (!w || AutoMovieGeometryMath.hypot(w[0], Math.SQRT2 * w[1], w[2]) > gain) {
      // Six points on one conic do not determine a quadratic. Preserve
      // the observed folds with Grinspun et al., Computing discrete shape
      // operators on general meshes (2006), eq. 4. Each m mᵀ term uses
      // the unit conormal m and the weight edge length / (2 area).
      averagedFaces.push(face);
      weights.length = 0;
      for (const [k, { bend, x, y }] of sides.entries())
        if (bend !== undefined)
          weights.push({ bend, xx: y * y / reaches[k]!, xy: -x * y / reaches[k]!, yy: x * x / reaches[k]! });
      break;
    }
    if (side.bend !== undefined)
      weights.push({ bend: side.bend, xx: w[0], xy: w[1], yy: w[2] });
    else {
      const row = rows[i]!;
      for (const stencil of interior)
        for (const { bend, xx, xy, yy } of stencil) {
          const jump: number = (row[0] * xx +
            row[1] * xy +
            row[2] * yy) /
            interior.length;
          weights.push({
            bend,
            xx: jump * w[0],
            xy: jump * w[1],
            yy: jump * w[2],
          });
        }
    }
  }
  if (!interior.length) return weights;
  const combined: Map<number, IFabricCurvature> = new Map();
  for (const { bend, xx, xy, yy } of weights) {
    const prior: IFabricCurvature | undefined = combined.get(bend);
    combined.set(bend, {
      bend,
      xx: (prior?.xx ?? 0) + xx,
      xy: (prior?.xy ?? 0) + xy,
      yy: (prior?.yy ?? 0) + yy,
    });
  }
  return [...combined.values()];
}
