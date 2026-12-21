import type { IGarmentPair } from "./IGarmentPair";
import { classifyGarmentPair } from "./classifyGarmentPair";
import { differentiateGarmentCross } from "./differentiateGarmentCross";
import { differentiateGarmentPair } from "./differentiateGarmentPair";
import { garmentPairBasis } from "./garmentPairBasis";
import { garmentPairShapes } from "./garmentPairShapes";
import { measureGarmentPair } from "./measureGarmentPair";
import { projectSemidefinite } from "./projectSemidefinite";
import { readGarmentPair } from "./readGarmentPair";

/**
 * An orthonormal basis of four vertices' relative motions. A distance
 * ignores common translation, so projecting a stencil's Hessian here
 * equals the source's projection over all twelve coordinates.
 */
const RELATIVE: readonly (readonly [number, number, number, number])[] = [
  [0.5, 0.5, -0.5, -0.5],
  [0.5, -0.5, 0.5, -0.5],
  [0.5, -0.5, -0.5, 0.5],
];
const THREE: readonly (readonly [number, number, number])[] = [
  [Math.SQRT1_2, -Math.SQRT1_2, 0],
  [1 / Math.sqrt(6), 1 / Math.sqrt(6), -2 / Math.sqrt(6)],
];
const TWO: readonly (readonly [number, number])[] = [[Math.SQRT1_2, -Math.SQRT1_2]];
const EVERY: readonly number[] = [0, 1, 2, 3];

interface IProjection {
  readonly active: readonly number[];
  readonly basis: readonly (readonly number[])[];
  readonly chunks: number;
  readonly frame: readonly (readonly number[])[];
}

/**
 * The incremental potential contact barrier of Codim-IPC 9c6cbe3a
 * (Apache-2.0), `Library/FEM/IPC.h`, `Compute_Barrier` with its gradient
 * and Hessian, and `Library/Math/BARRIER.h`.
 *
 * For a squared distance `s` and an offset `o`, with `d = s - o^2` and
 * `m = a^2 + 2 a o` at the activation distance `a`, each pair stores
 * `-k (d - m)^2 ln(d / m)`. Nearly parallel edges multiply it by the
 * mollifier `(2 - c / e) c / e` of `Math/Distance/EDGE_EDGE_MOLLIFIER.h`.
 */
export function prepareGarmentBarrier(activation: number): {
  /** Stored energy over the pairs, or null once a pair meets its offset. */
  energy: (pairs: readonly IGarmentPair[], positions: ArrayLike<number>) => number | null;
  /**
   * Emit each pair's vertex gradients and projected Hessian blocks, per unit
   * stiffness. Return false when a projection does not converge.
   */
  differentiate: (
    pairs: readonly IGarmentPair[],
    positions: ArrayLike<number>,
    force: (vertex: number, x: number, y: number, z: number) => void,
    block?: (row: number, column: number, values: Float64Array) => void,
  ) => boolean;
  /** Remember nearly touching pairs and report whether any has moved closer on the next step. */
  trackClosing: (pairs: readonly IGarmentPair[], positions: ArrayLike<number>) => () => boolean;
} {
  const y: Float64Array = new Float64Array(9);
  const gradient: Float64Array = new Float64Array(9);
  const hessian: Float64Array = new Float64Array(81);
  const slope: Float64Array = new Float64Array(9);
  const curve: Float64Array = new Float64Array(81);
  const relative: Float64Array = new Float64Array(81);
  const scratch: Float64Array = new Float64Array(81);
  const vectors: Float64Array = new Float64Array(81);
  const values: Float64Array = new Float64Array(27);
  const emitted: Float64Array = new Float64Array(9);
  const diffScratch: Float64Array = new Float64Array(18);
  // Each closest feature projects only its active vertices' relative motions:
  // two vertices give 3 coordinates, three give 6 and four give 9. The source
  // projects the same subspaces as its 6 by 6, 9 by 9 and 12 by 12 blocks.
  const projections = {
    point: garmentPairShapes.point.map(({ vertices }) => projection(false, vertices)),
    edges: garmentPairShapes.edges.map(({ vertices }) => projection(true, vertices)),
  };
  const parallelProjection = {
    point: projection(false, EVERY),
    edges: projection(true, EVERY),
  };

  function basis(count: number): readonly (readonly number[])[] {
    if (count === 2) return TWO;
    if (count === 3) return THREE;
    return RELATIVE;
  }

  function projection(edges: boolean, active: readonly number[]): IProjection {
    const units = basis(active.length);
    const rows = edges ? garmentPairBasis.edges : garmentPairBasis.point;
    const frame: number[][] = [0, 1, 2].map((ky: number): number[] =>
      units.map((unit: readonly number[]): number => {
        let sum: number = 0;
        for (let a: number = 0; a < active.length; ++a)
          sum += rows[ky]![active[a]!]! * unit[a]!;
        return sum;
      }),
    );
    return { active, basis: units, chunks: active.length - 1, frame };
  }

  function square(pair: IGarmentPair, positions: ArrayLike<number>): number {
    readGarmentPair(pair.edges, pair.vertices, positions, y);
    // A pair kept from an earlier pose can change its closest feature.
    return measureGarmentPair(pair.edges, classifyGarmentPair(pair.edges, y), y);
  }

  return {
    energy: (pairs, positions): number | null => {
      let sum: number = 0;
      for (const pair of pairs) {
        readGarmentPair(pair.edges, pair.vertices, positions, y);
        const { offset, parallel } = pair;
        const d: number = measureGarmentPair(pair.edges, pair.type, y) - offset * offset;
        const m: number = activation * activation + 2 * activation * offset;
        if (d <= 0) return null;
        if (d >= m) continue;
        let weight: number = 1;
        if (parallel) {
          const nx: number = y[1]! * y[5]! - y[2]! * y[4]!;
          const ny: number = y[2]! * y[3]! - y[0]! * y[5]!;
          const nz: number = y[0]! * y[4]! - y[1]! * y[3]!;
          const ratio: number = (nx * nx + ny * ny + nz * nz) / parallel;
          weight = (2 - ratio) * ratio;
        }
        sum -= weight * (d - m) ** 2 * Math.log(d / m);
      }
      return sum;
    },
    differentiate: (pairs, positions, force, block): boolean => {
      for (const { edges, vertices, type, offset, parallel } of pairs) {
        readGarmentPair(edges, vertices, positions, y);
        const d: number = differentiateGarmentPair(edges, type, y, gradient,
          block ? hessian : null, diffScratch) - offset * offset;
        const m: number = activation * activation + 2 * activation * offset;
        if (d >= m) continue;
        const log: number = Math.log(d / m);
        const t: number = d - m;
        const b1: number = -2 * t * log - t * t / d;
        const b2: number = -2 * log - 4 * t / d + (t / d) ** 2;
        if (parallel) {
          const c: number = differentiateGarmentCross(y, slope, block ? curve : null);
          const ratio: number = c / parallel;
          const e0: number = (2 - ratio) * ratio;
          const e1: number = 2 * (1 - ratio) / parallel;
          const b0: number = -t * t * log;
          if (block) {
            const e2: number = -2 / (parallel * parallel);
            for (let i: number = 0; i < 9; ++i)
              for (let j: number = 0; j < 9; ++j)
                hessian[9 * i + j] =
                  b0 * (e2 * slope[i]! * slope[j]! + e1 * curve[9 * i + j]!) +
                  e1 * b1 * (slope[i]! * gradient[j]! + gradient[i]! * slope[j]!) +
                  e0 * (b2 * gradient[i]! * gradient[j]! + b1 * hessian[9 * i + j]!);
          }
          for (let i: number = 0; i < 9; ++i)
            gradient[i] = e1 * b0 * slope[i]! + e0 * b1 * gradient[i]!;
        } else {
          if (block)
            for (let i: number = 0; i < 9; ++i)
              for (let j: number = 0; j < 9; ++j)
                hessian[9 * i + j] = b2 * gradient[i]! * gradient[j]! + b1 * hessian[9 * i + j]!;
          for (let i: number = 0; i < 9; ++i) gradient[i]! *= b1;
        }
        const selected: IProjection = parallel
          ? (edges ? parallelProjection.edges : parallelProjection.point)
          : (edges ? projections.edges : projections.point)[type]!;
        const pairBasis = edges ? garmentPairBasis.edges : garmentPairBasis.point;
        for (const i of selected.active) {
          let fx: number = 0;
          let fy: number = 0;
          let fz: number = 0;
          for (let k: number = 0; k < 3; ++k) {
            const weight: number = pairBasis[k]![i]!;
            fx += weight * gradient[3 * k]!;
            fy += weight * gradient[3 * k + 1]!;
            fz += weight * gradient[3 * k + 2]!;
          }
          force(vertices[i]!, fx, fy, fz);
        }
        if (!block) continue;
        restrict(selected.frame, selected.chunks);
        const dimension: number = 3 * selected.chunks;
        if (!projectSemidefinite(dimension, relative, vectors, values)) return false;
        for (let i: number = 0; i < selected.active.length; ++i)
          for (let j: number = 0; j < selected.active.length; ++j) {
            const row: number = selected.active[i]!;
            const column: number = selected.active[j]!;
            if (vertices[row]! < vertices[column]!) continue;
            emitted.fill(0);
            for (let k: number = 0; k < selected.chunks; ++k)
              for (let l: number = 0; l < selected.chunks; ++l) {
                const weight: number = selected.basis[k]![i]! * selected.basis[l]![j]!;
                for (let p: number = 0; p < 3; ++p)
                  for (let q: number = 0; q < 3; ++q)
                    emitted[3 * p + q]! += weight *
                      relative[dimension * (3 * k + p) + 3 * l + q]!;
              }
            block(vertices[row]!, vertices[column]!, emitted);
          }
      }
      return true;
    },
    trackClosing: (pairs, positions) => {
      // The near-contact distance is one nanometre beyond the offset.
      // (d - o)^2 < 1e-18 is equivalent to d^2 < (o + 1e-9)^2 for d >= o.
      // Subtracting o^2 from d^2 instead loses the cross term at finite thickness.
      const near: { pair: IGarmentPair; distance2: number }[] = [];
      for (const pair of pairs) {
        readGarmentPair(pair.edges, pair.vertices, positions, y);
        const distance2: number = measureGarmentPair(pair.edges, pair.type, y);
        if (distance2 < (pair.offset + 1e-9) ** 2) near.push({ pair, distance2 });
      }
      return (): boolean => near.some(({ pair, distance2 }) => square(pair, positions) < distance2);
    },
  };

  /**
   * Write the active relative Hessian into `relative`.
   *
   * `frame` maps the active relative chunks to the pair's `u`, `w`, `v`
   * chunks. Only the active subspace is projected, matching the source's
   * per-feature Hessian size.
   */
  function restrict(frame: readonly (readonly number[])[], chunks: number): void {
    for (let k: number = 0; k < chunks; ++k)
      for (let p: number = 0; p < 3; ++p)
        for (let j: number = 0; j < 9; ++j) {
          let sum: number = 0;
          for (let l: number = 0; l < 3; ++l)
            sum += frame[l]![k]! * hessian[9 * (3 * l + p) + j]!;
          scratch[9 * (3 * k + p) + j] = sum;
        }
    const dimension: number = 3 * chunks;
    for (let k: number = 0; k < chunks; ++k)
      for (let p: number = 0; p < 3; ++p)
        for (let l: number = 0; l < chunks; ++l)
          for (let q: number = 0; q < 3; ++q) {
            let sum: number = 0;
            for (let m: number = 0; m < 3; ++m)
              sum += scratch[9 * (3 * k + p) + 3 * m + q]! * frame[m]![l]!;
            relative[dimension * (3 * k + p) + 3 * l + q] = sum;
          }
  }
}
