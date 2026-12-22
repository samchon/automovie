import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import { projectSemidefinite } from "../garment-barrier/projectSemidefinite";
import type { IFabricBend } from "./IFabricBend";
import type { IFabricCurvature } from "./IFabricCurvature";
import type { IFabricElement } from "./IFabricElement";
import type { IFabricStrainLimit } from "./IFabricStrainLimit";
import { addStrainTangent } from "./addStrainTangent";
import { strainPenalty } from "./strainPenalty";
import { yarnStress } from "./yarnStress";

/** An orthonormal basis of three corners' relative motions. */
const RELATIVE: readonly (readonly [number, number, number])[] = [
  [-Math.SQRT1_2, Math.SQRT1_2, 0],
  [-1 / Math.sqrt(6), -1 / Math.sqrt(6), 2 / Math.sqrt(6)],
];

/**
 * Emit the fabric's positive semidefinite tangent as 3 by 3 particle
 * blocks on and below the diagonal.
 *
 * Membrane: Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/MEMBRANE.h`,
 * `Compute_Membrane_Hessian`, which projects each element's 9 by 9 nodal
 * Hessian. That Hessian ignores common translation. It is therefore
 * projected over two orthonormal relative motions of the corners, where
 * the nonzero eigenvalues and their vectors are the same.
 *
 * Bending: Newton f895949fd4 (Apache-2.0),
 * `newton/_src/solvers/vbd/particle_vbd_kernels.py`,
 * `evaluate_dihedral_angle_based_bending_force_hessian`. Keep the outer
 * product of the angle derivatives, here of the three curvature
 * components each face integrates.
 *
 * Return false when a projection does not converge.
 */
export function prepareFabricTangent(
  fabric: IAutoMovieGarmentFabric,
  elements: readonly IFabricElement[],
  bends: readonly IFabricBend[],
  curvature: readonly (readonly IFabricCurvature[])[],
  limit?: IFabricStrainLimit,
  diagonalBending: boolean = false,
): (
  xyz: Float64Array,
  block: (row: number, column: number, values: Float64Array) => void,
) => boolean {
  const stress = new Float64Array(7);
  const local: Float64Array = new Float64Array(36);
  const nodal: Float64Array = new Float64Array(36);
  const vectors: Float64Array = new Float64Array(36);
  const values: Float64Array = new Float64Array(18);
  const emitted: Float64Array = new Float64Array(9);
  const slopes: Float64Array = new Float64Array(12 * bends.length);
  const bendScratch: Float64Array = new Float64Array(12);
  const u: Float64Array = new Float64Array(3);
  const v: Float64Array = new Float64Array(3);
  // Each yarn's corner gradient on the relative motions depends only on its
  // fixed material frame; compute it once at preparation. The four block
  // coefficients of the membrane Hessian are fixed in the same frame.
  const elementEnds = elements.map(({ warp, weft }) => RELATIVE.map(
    ([first, second, third]) => [
      (second - first) * warp[0] + (third - first) * warp[1],
      (second - first) * weft[0] + (third - first) * weft[1],
    ] as const,
  ));
  const elementWeights = elements.map(({ area }, index) => {
    const ends = elementEnds[index]!;
    const [u0, v0] = ends[0]!;
    const [u1, v1] = ends[1]!;
    return Float64Array.of(
      area * u0 * u0, area * u0 * v0, area * v0 * u0, area * v0 * v0,
      area * u0 * u1, area * u0 * v1, area * v0 * u1, area * v0 * v1,
      area * u1 * u0, area * u1 * v0, area * v1 * u0, area * v1 * v0,
      area * u1 * u1, area * u1 * v1, area * v1 * u1, area * v1 * v1,
    );
  });
  // Each face's particles, and each hinge's places among them.
  const supports = curvature.map((weights) => {
    const vertices: number[] = [...new Set(weights.flatMap(({ bend }) => bends[bend]!.vertices))];
    return { vertices, rows: weights.map(({ bend, xx, xy, yy }) => ({
      bend, parts: [xx, Math.SQRT2 * xy, yy] as const,
      places: bends[bend]!.vertices.map((v) => vertices.indexOf(v)),
    })) };
  });
  const widest: number = supports.reduce((size, { vertices }) => Math.max(size, vertices.length), 0);
  const modes: Float64Array = new Float64Array(9 * widest);

  // Pre-index every unique static lower-triangle (row >= col) 3x3 block across
  // all membrane elements and bending supports into a single flat accumulator
  // so every Newton iteration emits each unique block once (zero duplicate
  // hash-table insertions into the sparse linear system).
  let maxVert: number = 0;
  for (let i: number = 0; i < elements.length; ++i) {
    const verts = elements[i]!.vertices;
    if (verts[0] > maxVert) maxVert = verts[0];
    if (verts[1] > maxVert) maxVert = verts[1];
    if (verts[2] > maxVert) maxVert = verts[2];
  }
  const stride: number = maxVert + 1;
  const blockSlots: Map<number, number> = new Map();
  const uniqueRowsList: number[] = [];
  const uniqueColsList: number[] = [];
  const slotOf = (row: number, col: number): number => {
    const key: number = row * stride + col;
    let slot: number | undefined = blockSlots.get(key);
    if (slot === undefined) {
      slot = uniqueRowsList.length;
      blockSlots.set(key, slot);
      uniqueRowsList.push(row);
      uniqueColsList.push(col);
    }
    return 9 * slot;
  };

  // For each membrane element, precompute its 6 lower-triangle pairs' flat
  // accumulator offsets and 4 scalar relative-basis weights [w00, w01, w10, w11].
  const elemBase: Int32Array = new Int32Array(6 * elements.length);
  const elemW: Float64Array = new Float64Array(24 * elements.length);
  for (let idx: number = 0; idx < elements.length; ++idx) {
    const verts = elements[idx]!.vertices;
    let p: number = 0;
    for (let i: number = 0; i < 3; ++i) {
      const vi: number = verts[i]!;
      for (let j: number = 0; j < 3; ++j) {
        const vj: number = verts[j]!;
        if (vi < vj) continue;
        elemBase[6 * idx + p] = slotOf(vi, vj);
        const wOff: number = 24 * idx + 4 * p;
        const r0i: number = RELATIVE[0]![i]!;
        const r1i: number = RELATIVE[1]![i]!;
        const r0j: number = RELATIVE[0]![j]!;
        const r1j: number = RELATIVE[1]![j]!;
        elemW[wOff] = r0i * r0j;
        elemW[wOff + 1] = r0i * r1j;
        elemW[wOff + 2] = r1i * r0j;
        elemW[wOff + 3] = r1i * r1j;
        ++p;
      }
    }
  }

  // Sort each bending face's vertex list in descending order so j >= i implies
  // row >= column without branching, and precompute flat accumulator offsets.
  const bendSupports = fabric.bending
    ? supports.map((sup, face) => {
        const sortedVerts: number[] = [...sup.vertices].sort((a, b) => b - a);
        const rows = curvature[face]!.map(({ bend, xx, xy, yy }) => ({
          bend,
          p0: xx,
          p1: Math.SQRT2 * xy,
          p2: yy,
          places: bends[bend]!.vertices.map((v) => sortedVerts.indexOf(v)),
        }));
        const len: number = sortedVerts.length;
        const pairCount: number = diagonalBending ? len : (len * (len + 1)) / 2;
        const bases: Int32Array = new Int32Array(pairCount);
        let at: number = 0;
        for (let i: number = 0; i < len; ++i) {
          const row: number = sortedVerts[i]!;
          const jEnd: number = diagonalBending ? i + 1 : len;
          for (let j: number = i; j < jEnd; ++j) {
            bases[at++] = slotOf(row, sortedVerts[j]!);
          }
        }
        return {
          len,
          stiffness: fabric.bending * elements[face]!.area,
          rows,
          bases,
        };
      })
    : [];

  const uniqueCount: number = uniqueRowsList.length;
  const uniqueRows: Int32Array = Int32Array.from(uniqueRowsList);
  const uniqueCols: Int32Array = Int32Array.from(uniqueColsList);
  const accum: Float64Array = new Float64Array(9 * uniqueCount);

  return (xyz, block): boolean => {
    accum.fill(0);
    for (let index: number = 0; index < elements.length; ++index) {
      const { vertices, warp, weft } = elements[index]!;
      const a: number = 3 * vertices[0];
      const b: number = 3 * vertices[1];
      const c: number = 3 * vertices[2];
      const x0: number = xyz[b]! - xyz[a]!;
      const y0: number = xyz[c]! - xyz[a]!;
      const x1: number = xyz[b + 1]! - xyz[a + 1]!;
      const y1: number = xyz[c + 1]! - xyz[a + 1]!;
      const x2: number = xyz[b + 2]! - xyz[a + 2]!;
      const y2: number = xyz[c + 2]! - xyz[a + 2]!;
      const u0: number = warp[0] * x0 + warp[1] * y0;
      const u1: number = warp[0] * x1 + warp[1] * y1;
      const u2: number = warp[0] * x2 + warp[1] * y2;
      const v0: number = weft[0] * x0 + weft[1] * y0;
      const v1: number = weft[0] * x1 + weft[1] * y1;
      const v2: number = weft[0] * x2 + weft[1] * y2;
      u[0] = u0; u[1] = u1; u[2] = u2;
      v[0] = v0; v[1] = v1; v[2] = v2;
      const uu: number = u0 * u0 + u1 * u1 + u2 * u2;
      const vv: number = v0 * v0 + v1 * v1 + v2 * v2;
      const uv: number = u0 * v0 + u1 * v1 + u2 * v2;
      const s: number = yarnStress(fabric.warp, uu);
      const t: number = yarnStress(fabric.weft, vv);
      const g: number = fabric.shear * uv;
      const fWarp: number = fabric.warp;
      const fWeft: number = fabric.weft;
      const fShear: number = fabric.shear;
      for (let p: number = 0; p < 3; ++p) {
        const up: number = u[p]!;
        const vp: number = v[p]!;
        const rowTop: number = 6 * p;
        const rowBot: number = 6 * (3 + p);
        for (let q: number = 0; q < 3; ++q) {
          const same: number = p === q ? 1 : 0;
          const uq: number = u[q]!;
          const vq: number = v[q]!;
          local[rowTop + q] = s * same + fWarp * up * uq + fShear * vp * vq;
          local[rowBot + 3 + q] = t * same + fWeft * vp * vq + fShear * up * uq;
          const mixed: number = g * same + fShear * vp * uq;
          local[rowTop + 3 + q] = mixed;
          local[6 * (3 + q) + p] = mixed;
        }
      }
      if (limit && strainPenalty(limit, uu, vv, uv, stress) > 0)
        addStrainTangent(limit, u, v, stress, local);
      // Each yarn's corner gradient, resolved on the relative motions.
      const weights = elementWeights[index]!;
      for (let i: number = 0; i < 2; ++i)
        for (let j: number = 0; j < 2; ++j) {
          const at: number = 4 * (2 * i + j);
          const aij: number = weights[at]!;
          const bij: number = weights[at + 1]!;
          const cij: number = weights[at + 2]!;
          const dij: number = weights[at + 3]!;
          for (let p: number = 0; p < 3; ++p) {
            const row: number = 6 * (3 * i + p) + 3 * j;
            const top: number = 6 * p;
            const bottom: number = 6 * (3 + p);
            nodal[row] = aij * local[top]! + bij * local[top + 3]! +
              cij * local[bottom]! + dij * local[bottom + 3]!;
            nodal[row + 1] = aij * local[top + 1]! + bij * local[top + 4]! +
              cij * local[bottom + 1]! + dij * local[bottom + 4]!;
            nodal[row + 2] = aij * local[top + 2]! + bij * local[top + 5]! +
              cij * local[bottom + 2]! + dij * local[bottom + 5]!;
          }
        }
      if (!projectSemidefinite(6, nodal, vectors, values, true)) return false;
      const bStart: number = 6 * index;
      const wStart: number = 24 * index;
      for (let p: number = 0; p < 6; ++p) {
        const base: number = elemBase[bStart + p]!;
        const wOff: number = wStart + 4 * p;
        const w00: number = elemW[wOff]!;
        const w01: number = elemW[wOff + 1]!;
        const w10: number = elemW[wOff + 2]!;
        const w11: number = elemW[wOff + 3]!;
        if (w00 !== 0) {
          accum[base]! += w00 * nodal[0]!;
          accum[base + 1]! += w00 * nodal[1]!;
          accum[base + 2]! += w00 * nodal[2]!;
          accum[base + 3]! += w00 * nodal[6]!;
          accum[base + 4]! += w00 * nodal[7]!;
          accum[base + 5]! += w00 * nodal[8]!;
          accum[base + 6]! += w00 * nodal[12]!;
          accum[base + 7]! += w00 * nodal[13]!;
          accum[base + 8]! += w00 * nodal[14]!;
        }
        if (w01 !== 0) {
          accum[base]! += w01 * nodal[3]!;
          accum[base + 1]! += w01 * nodal[4]!;
          accum[base + 2]! += w01 * nodal[5]!;
          accum[base + 3]! += w01 * nodal[9]!;
          accum[base + 4]! += w01 * nodal[10]!;
          accum[base + 5]! += w01 * nodal[11]!;
          accum[base + 6]! += w01 * nodal[15]!;
          accum[base + 7]! += w01 * nodal[16]!;
          accum[base + 8]! += w01 * nodal[17]!;
        }
        if (w10 !== 0) {
          accum[base]! += w10 * nodal[18]!;
          accum[base + 1]! += w10 * nodal[19]!;
          accum[base + 2]! += w10 * nodal[20]!;
          accum[base + 3]! += w10 * nodal[24]!;
          accum[base + 4]! += w10 * nodal[25]!;
          accum[base + 5]! += w10 * nodal[26]!;
          accum[base + 6]! += w10 * nodal[30]!;
          accum[base + 7]! += w10 * nodal[31]!;
          accum[base + 8]! += w10 * nodal[32]!;
        }
        if (w11 !== 0) {
          accum[base]! += w11 * nodal[21]!;
          accum[base + 1]! += w11 * nodal[22]!;
          accum[base + 2]! += w11 * nodal[23]!;
          accum[base + 3]! += w11 * nodal[27]!;
          accum[base + 4]! += w11 * nodal[28]!;
          accum[base + 5]! += w11 * nodal[29]!;
          accum[base + 6]! += w11 * nodal[33]!;
          accum[base + 7]! += w11 * nodal[34]!;
          accum[base + 8]! += w11 * nodal[35]!;
        }
      }
    }
    if (fabric.bending) {
      for (let i: number = 0; i < bends.length; ++i) {
        const result: ArrayLike<number> | null = bends[i]!.gradient(xyz, bendScratch);
        const dst: number = 12 * i;
        if (result !== null) {
          for (let k: number = 0; k < 12; ++k) slopes[dst + k] = result[k]!;
        } else {
          slopes.fill(0, dst, dst + 12);
        }
      }
      for (let face: number = 0; face < bendSupports.length; ++face) {
        const { len, stiffness, rows, bases } = bendSupports[face]!;
        const size: number = 3 * len;
        modes.fill(0, 0, 3 * size);
        const size2: number = size * 2;
        for (let rIdx: number = 0; rIdx < rows.length; ++rIdx) {
          const { bend, p0, p1, p2, places } = rows[rIdx]!;
          const bendBase: number = 12 * bend;
          for (let i: number = 0; i < places.length; ++i) {
            const dst: number = 3 * places[i]!;
            const src: number = bendBase + 3 * i;
            const sx: number = slopes[src]!;
            const sy: number = slopes[src + 1]!;
            const sz: number = slopes[src + 2]!;
            modes[dst]! += p0 * sx;
            modes[dst + 1]! += p0 * sy;
            modes[dst + 2]! += p0 * sz;
            modes[size + dst]! += p1 * sx;
            modes[size + dst + 1]! += p1 * sy;
            modes[size + dst + 2]! += p1 * sz;
            modes[size2 + dst]! += p2 * sx;
            modes[size2 + dst + 1]! += p2 * sy;
            modes[size2 + dst + 2]! += p2 * sz;
          }
        }
        let at: number = 0;
        for (let i: number = 0; i < len; ++i) {
          const i3: number = 3 * i;
          const a00: number = stiffness * modes[i3]!;
          const a01: number = stiffness * modes[i3 + 1]!;
          const a02: number = stiffness * modes[i3 + 2]!;
          const a10: number = stiffness * modes[size + i3]!;
          const a11: number = stiffness * modes[size + i3 + 1]!;
          const a12: number = stiffness * modes[size + i3 + 2]!;
          const a20: number = stiffness * modes[size2 + i3]!;
          const a21: number = stiffness * modes[size2 + i3 + 1]!;
          const a22: number = stiffness * modes[size2 + i3 + 2]!;
          const jEnd: number = diagonalBending ? i + 1 : len;
          for (let j: number = i; j < jEnd; ++j) {
            const base: number = bases[at++]!;
            const j3: number = 3 * j;
            const b00: number = modes[j3]!;
            const b01: number = modes[j3 + 1]!;
            const b02: number = modes[j3 + 2]!;
            const b10: number = modes[size + j3]!;
            const b11: number = modes[size + j3 + 1]!;
            const b12: number = modes[size + j3 + 2]!;
            const b20: number = modes[size2 + j3]!;
            const b21: number = modes[size2 + j3 + 1]!;
            const b22: number = modes[size2 + j3 + 2]!;
            accum[base]! += a00 * b00 + a10 * b10 + a20 * b20;
            accum[base + 1]! += a00 * b01 + a10 * b11 + a20 * b21;
            accum[base + 2]! += a00 * b02 + a10 * b12 + a20 * b22;
            accum[base + 3]! += a01 * b00 + a11 * b10 + a21 * b20;
            accum[base + 4]! += a01 * b01 + a11 * b11 + a21 * b21;
            accum[base + 5]! += a01 * b02 + a11 * b12 + a21 * b22;
            accum[base + 6]! += a02 * b00 + a12 * b10 + a22 * b20;
            accum[base + 7]! += a02 * b01 + a12 * b11 + a22 * b21;
            accum[base + 8]! += a02 * b02 + a12 * b12 + a22 * b22;
          }
        }
      }
    }
    for (let uIdx: number = 0, base: number = 0; uIdx < uniqueCount; ++uIdx, base += 9) {
      emitted[0] = accum[base]!;
      emitted[1] = accum[base + 1]!;
      emitted[2] = accum[base + 2]!;
      emitted[3] = accum[base + 3]!;
      emitted[4] = accum[base + 4]!;
      emitted[5] = accum[base + 5]!;
      emitted[6] = accum[base + 6]!;
      emitted[7] = accum[base + 7]!;
      emitted[8] = accum[base + 8]!;
      block(uniqueRows[uIdx]!, uniqueCols[uIdx]!, emitted);
    }
    return true;
  };
}
