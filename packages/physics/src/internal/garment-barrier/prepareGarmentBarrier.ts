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
  readonly basisFlat: Float64Array;
  readonly chunks: number;
  readonly frameFlat: Float64Array;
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
    force: ((vertex: number, x: number, y: number, z: number) => void) | null,
    block?: (row: number, column: number, values: Float64Array) => void,
    freeCount?: number,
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
    const chunks: number = active.length - 1;
    const rows = edges ? garmentPairBasis.edges : garmentPairBasis.point;
    const frameFlat: Float64Array = new Float64Array(3 * chunks);
    for (let ky: number = 0; ky < 3; ++ky) {
      for (let c: number = 0; c < chunks; ++c) {
        const unit = units[c]!;
        let sum: number = 0;
        for (let a: number = 0; a < active.length; ++a)
          sum += rows[ky]![active[a]!]! * unit[a]!;
        frameFlat[ky * chunks + c] = sum;
      }
    }
    const basisFlat: Float64Array = new Float64Array(chunks * active.length);
    for (let c: number = 0; c < chunks; ++c)
      for (let a: number = 0; a < active.length; ++a)
        basisFlat[c * active.length + a] = units[c]![a]!;
    return { active, basisFlat, chunks, frameFlat };
  }

  function square(pair: IGarmentPair, positions: ArrayLike<number>): number {
    readGarmentPair(pair.edges, pair.vertices, positions, y);
    // A pair kept from an earlier pose can change its closest feature.
    return measureGarmentPair(pair.edges, classifyGarmentPair(pair.edges, y), y);
  }

  return {
    energy: (pairs, positions): number | null => {
      let sum: number = 0;
      for (let pi: number = 0; pi < pairs.length; ++pi) {
        const pair: IGarmentPair = pairs[pi]!;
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
    differentiate: (pairs, positions, force, block, freeCount): boolean => {
      for (let pi: number = 0; pi < pairs.length; ++pi) {
        const { edges, vertices, type, offset, parallel } = pairs[pi]!;
        readGarmentPair(edges, vertices, positions, y);
        const selected: IProjection = parallel
          ? (edges ? parallelProjection.edges : parallelProjection.point)
          : (edges ? projections.edges : projections.point)[type]!;
        const shape = (edges ? garmentPairShapes.edges : garmentPairShapes.point)[type]!;
        const isPointPoint: boolean = !parallel && shape.separation !== null && shape.edge === null;
        if (isPointPoint && force === null && block !== undefined) {
          const sep = shape.separation!;
          const s0: number = sep[0];
          const s1: number = sep[1];
          const s2: number = sep[2];
          const d0: number = s0 * y[0]! + s1 * y[3]! + s2 * y[6]!;
          const d1: number = s0 * y[1]! + s1 * y[4]! + s2 * y[7]!;
          const d2: number = s0 * y[2]! + s1 * y[5]! + s2 * y[8]!;
          const sq: number = d0 * d0 + d1 * d1 + d2 * d2;
          const d: number = sq - offset * offset;
          const m: number = activation * activation + 2 * activation * offset;
          if (d >= m) continue;
          const log: number = Math.log(d / m);
          const t: number = d - m;
          const b1: number = -2 * t * log - t * t / d;
          const b2: number = -2 * log - 4 * t / d + (t / d) ** 2;
          // Exact closed-form PSD projection for 2-vertex point-point barrier:
          // perpendicular eigenvalues are 4*b1 < 0 (clamped to 0), radial eigenvalue is 4*b1 + 8*b2*sq.
          const radial: number = 2 * b1 + 4 * b2 * sq;
          if (radial <= 0) continue;
          const coeff: number = radial / sq;
          const v0: number = vertices[selected.active[0]!]!;
          const v1: number = vertices[selected.active[1]!]!;
          const vertexLimit: number = freeCount ?? Infinity;
          const e00: number = coeff * d0 * d0;
          const e01: number = coeff * d0 * d1;
          const e02: number = coeff * d0 * d2;
          const e11: number = coeff * d1 * d1;
          const e12: number = coeff * d1 * d2;
          const e22: number = coeff * d2 * d2;
          emitted[0] = e00; emitted[1] = e01; emitted[2] = e02;
          emitted[3] = e01; emitted[4] = e11; emitted[5] = e12;
          emitted[6] = e02; emitted[7] = e12; emitted[8] = e22;
          if (v0 < vertexLimit) block(v0, v0, emitted);
          if (v1 < vertexLimit) block(v1, v1, emitted);
          if (v0 < vertexLimit && v1 < vertexLimit) {
            emitted[0] = -e00; emitted[1] = -e01; emitted[2] = -e02;
            emitted[3] = -e01; emitted[4] = -e11; emitted[5] = -e12;
            emitted[6] = -e02; emitted[7] = -e12; emitted[8] = -e22;
            if (v0 > v1) block(v0, v1, emitted);
            else block(v1, v0, emitted);
          }
          continue;
        }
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
          if (force !== null) {
            for (let i: number = 0; i < 9; ++i)
              gradient[i] = e1 * b0 * slope[i]! + e0 * b1 * gradient[i]!;
          }
        } else {
          if (block)
            for (let i: number = 0; i < 9; ++i)
              for (let j: number = 0; j < 9; ++j)
                hessian[9 * i + j] = b2 * gradient[i]! * gradient[j]! + b1 * hessian[9 * i + j]!;
          if (force !== null) {
            for (let i: number = 0; i < 9; ++i) gradient[i]! *= b1;
          }
        }
        const active = selected.active;
        const activeLen: number = active.length;
        if (force !== null) {
          const pairBasis = edges ? garmentPairBasis.edges : garmentPairBasis.point;
          const bRow0 = pairBasis[0]!;
          const bRow1 = pairBasis[1]!;
          const bRow2 = pairBasis[2]!;
          for (let ai: number = 0; ai < activeLen; ++ai) {
            const i: number = active[ai]!;
            const w0: number = bRow0[i]!;
            const w1: number = bRow1[i]!;
            const w2: number = bRow2[i]!;
            force(
              vertices[i]!,
              w0 * gradient[0]! + w1 * gradient[3]! + w2 * gradient[6]!,
              w0 * gradient[1]! + w1 * gradient[4]! + w2 * gradient[7]!,
              w0 * gradient[2]! + w1 * gradient[5]! + w2 * gradient[8]!,
            );
          }
        }
        if (!block) continue;
        restrict(selected.frameFlat, selected.chunks);
        const dimension: number = 3 * selected.chunks;
        if (!projectSemidefinite(dimension, relative, vectors, values)) return false;
        const chunks: number = selected.chunks;
        const basisFlat: Float64Array = selected.basisFlat;
        const vertexLimit: number = freeCount ?? Infinity;
        for (let i: number = 0; i < activeLen; ++i) {
          const row: number = selected.active[i]!;
          const vRow: number = vertices[row]!;
          if (vRow >= vertexLimit) continue;
          for (let j: number = 0; j < activeLen; ++j) {
            const column: number = selected.active[j]!;
            const vCol: number = vertices[column]!;
            if (vRow < vCol || vCol >= vertexLimit) continue;
            emitted.fill(0);
            for (let k: number = 0; k < chunks; ++k) {
              const bki: number = basisFlat[k * activeLen + i]!;
              if (bki === 0) continue;
              const k3: number = 3 * k;
              for (let l: number = 0; l < chunks; ++l) {
                const blj: number = basisFlat[l * activeLen + j]!;
                if (blj === 0) continue;
                const weight: number = bki * blj;
                const l3: number = 3 * l;
                for (let p: number = 0; p < 3; ++p) {
                  const src: number = dimension * (k3 + p) + l3;
                  const dst: number = 3 * p;
                  emitted[dst]! += weight * relative[src]!;
                  emitted[dst + 1]! += weight * relative[src + 1]!;
                  emitted[dst + 2]! += weight * relative[src + 2]!;
                }
              }
            }
            block(vRow, vCol, emitted);
          }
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
  function restrict(frameFlat: Float64Array, chunks: number): void {
    for (let k: number = 0; k < chunks; ++k) {
      const f0k: number = frameFlat[k]!;
      const f1k: number = frameFlat[chunks + k]!;
      const f2k: number = frameFlat[2 * chunks + k]!;
      for (let p: number = 0; p < 3; ++p) {
        const dstRow: number = 9 * (3 * k + p);
        const h0: number = 9 * p;
        const h1: number = 9 * (3 + p);
        const h2: number = 9 * (6 + p);
        for (let j: number = 0; j < 9; ++j)
          scratch[dstRow + j] =
            f0k * hessian[h0 + j]! + f1k * hessian[h1 + j]! + f2k * hessian[h2 + j]!;
      }
    }
    const dimension: number = 3 * chunks;
    for (let k: number = 0; k < chunks; ++k)
      for (let p: number = 0; p < 3; ++p) {
        const srcRow: number = 9 * (3 * k + p);
        const relRow: number = dimension * (3 * k + p);
        for (let l: number = 0; l < chunks; ++l) {
          const f0l: number = frameFlat[l]!;
          const f1l: number = frameFlat[chunks + l]!;
          const f2l: number = frameFlat[2 * chunks + l]!;
          const relCol: number = relRow + 3 * l;
          for (let q: number = 0; q < 3; ++q)
            relative[relCol + q] =
              scratch[srcRow + q]! * f0l +
              scratch[srcRow + 3 + q]! * f1l +
              scratch[srcRow + 6 + q]! * f2l;
        }
      }
  }
}
