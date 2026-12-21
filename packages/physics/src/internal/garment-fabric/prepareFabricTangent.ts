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
  return (xyz, block): boolean => {
    for (let index: number = 0; index < elements.length; ++index) {
      const { vertices, warp, weft } = elements[index]!;
      const a: number = 3 * vertices[0];
      const b: number = 3 * vertices[1];
      const c: number = 3 * vertices[2];
      for (let k: number = 0; k < 3; ++k) {
        const x: number = xyz[b + k]! - xyz[a + k]!;
        const y: number = xyz[c + k]! - xyz[a + k]!;
        u[k] = warp[0] * x + warp[1] * y;
        v[k] = weft[0] * x + weft[1] * y;
      }
      const uu = u[0]! * u[0]! + u[1]! * u[1]! + u[2]! * u[2]!;
      const vv = v[0]! * v[0]! + v[1]! * v[1]! + v[2]! * v[2]!;
      const uv = u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
      const s: number = yarnStress(fabric.warp, uu);
      const t: number = yarnStress(fabric.weft, vv);
      const g: number = fabric.shear * uv;
      for (let p: number = 0; p < 3; ++p)
        for (let q: number = 0; q < 3; ++q) {
          const same: number = p === q ? 1 : 0;
          local[6 * p + q] = s * same + fabric.warp * u[p]! * u[q]! + fabric.shear * v[p]! * v[q]!;
          local[6 * (3 + p) + 3 + q] = t * same + fabric.weft * v[p]! * v[q]! + fabric.shear * u[p]! * u[q]!;
          const mixed: number = g * same + fabric.shear * v[p]! * u[q]!;
          local[6 * p + 3 + q] = mixed;
          local[6 * (3 + q) + p] = mixed;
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
            for (let q: number = 0; q < 3; ++q)
              nodal[row + q] = aij * local[top + q]! + bij * local[top + 3 + q]! +
                cij * local[bottom + q]! + dij * local[bottom + 3 + q]!;
          }
        }
      if (!projectSemidefinite(6, nodal, vectors, values, true)) return false;
      for (let i: number = 0; i < 3; ++i) {
        const vi: number = vertices[i]!;
        for (let j: number = 0; j < 3; ++j) {
          const vj: number = vertices[j]!;
          if (vi < vj) continue;
          emitted.fill(0);
          for (let k: number = 0; k < 2; ++k) {
            const first: number = RELATIVE[k]![i]!;
            if (first === 0) continue;
            for (let l: number = 0; l < 2; ++l) {
              const second: number = RELATIVE[l]![j]!;
              if (second === 0) continue;
              const weight: number = first * second;
              for (let p: number = 0; p < 3; ++p) {
                const source: number = 6 * (3 * k + p) + 3 * l;
                const target: number = 3 * p;
                emitted[target]! += weight * nodal[source]!;
                emitted[target + 1]! += weight * nodal[source + 1]!;
                emitted[target + 2]! += weight * nodal[source + 2]!;
              }
            }
          }
          block(vi, vj, emitted);
        }
      }
    }
    if (!fabric.bending) return true;
    for (let i: number = 0; i < bends.length; ++i) {
      const result: ArrayLike<number> | null = bends[i]!.gradient(xyz, bendScratch);
      if (result !== null)
        for (let k: number = 0; k < 12; ++k) slopes[12 * i + k] = result[k]!;
    }
    for (let face: number = 0; face < supports.length; ++face) {
      const { vertices, rows } = supports[face]!;
      const stiffness: number =
        fabric.bending * elements[face]!.area;
      const size: number = 3 * vertices.length;
      modes.fill(0, 0, 3 * size);
      const size2: number = size * 2;
      for (let rIdx: number = 0; rIdx < rows.length; ++rIdx) {
        const { bend, parts, places } = rows[rIdx]!;
        const p0: number = parts[0];
        const p1: number = parts[1];
        const p2: number = parts[2];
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
      for (let i: number = 0; i < vertices.length; ++i) {
        const row: number = vertices[i]!;
        const i3: number = 3 * i;
        for (let j: number = 0; j < vertices.length; ++j) {
          const column: number = vertices[j]!;
          if (row < column) continue;
          const j3: number = 3 * j;
          for (let p: number = 0; p < 3; ++p) {
            const m0i: number = modes[i3 + p]!;
            const m1i: number = modes[size + i3 + p]!;
            const m2i: number = modes[size2 + i3 + p]!;
            const dst: number = 3 * p;
            for (let q: number = 0; q < 3; ++q) {
              emitted[dst + q] = stiffness * (
                m0i * modes[j3 + q]! +
                m1i * modes[size + j3 + q]! +
                m2i * modes[size2 + j3 + q]!
              );
            }
          }
          block(row, column, emitted);
        }
      }
    }
    return true;
  };
}
