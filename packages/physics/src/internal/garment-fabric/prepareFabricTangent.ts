import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import type { IFabricBend } from "./IFabricBend";
import type { IFabricCurvature } from "./IFabricCurvature";
import type { IFabricElement } from "./IFabricElement";
import type { IFabricStrainLimit } from "./IFabricStrainLimit";
import { measurePackedAreas } from "./measurePackedAreas";
import { measureStrainCurvature } from "./measureStrainCurvature";
import { packingPenalty } from "./packingPenalty";
import { strainPenalty } from "./strainPenalty";
import { yarnStress } from "./yarnStress";

/**
 * Emit the fabric's positive semidefinite tangent as 3 by 3 particle
 * blocks on and below the diagonal.
 *
 * Membrane: a face's Hessian is the sum of the moduli acting on the change of strain,
 * which are never negative, and the stress acting on every direction alike. As Choi
 * and Ko's "Stable but Responsive Cloth" (2002) leaves out the second part of a
 * compressed spring, its negative principal stresses are left out here. The result is
 * exact for taut cloth and never less than the exact one.
 *
 * Bending: Newton f895949fd4 (Apache-2.0),
 * `newton/_src/solvers/vbd/particle_vbd_kernels.py`,
 * `evaluate_dihedral_angle_based_bending_force_hessian`.
 * Keep the outer product of the angle derivatives, here of the three curvature
 * components each face integrates. With `flat`, take instead their size on the flat
 * sheet in every direction, on the diagonal alone. That bound never changes.
 *
 * @param loads What the stretch limit has given each face, read at every call.
 */
export function prepareFabricTangent(
  fabric: IAutoMovieGarmentFabric,
  elements: readonly IFabricElement[],
  bends: readonly IFabricBend[],
  curvature: readonly (readonly IFabricCurvature[])[],
  limit: IFabricStrainLimit | undefined,
  loads: Float64Array,
  flat: boolean = false,
): (
  xyz: Float64Array,
  block: (row: number, column: number, values: Float64Array) => void,
) => void {
  const stress: Float64Array = new Float64Array(7);
  const packed: Float64Array = measurePackedAreas(fabric.thickness, elements);
  /** Entries 11, 12, 13, 22, 23 and 33 of a face's moduli. */
  const moduli: Float64Array = new Float64Array(6);
  const emitted: Float64Array = new Float64Array(9);

  // Every block is accumulated in one place, so each is emitted once.
  const stride: number = 1 +
    elements.reduce((most, { vertices }) => Math.max(most, ...vertices), 0);
  const slots: Map<number, number> = new Map();
  const slotOf = (row: number, column: number): number => {
    const key: number = row * stride + column;
    let slot: number | undefined = slots.get(key);
    if (slot === undefined) slots.set(key, slot = slots.size);
    return 9 * slot;
  };

  // The products of the yarn gradients of each pair of corners, times the area.
  const bases: Int32Array = new Int32Array(6 * elements.length);
  const products: Float64Array = new Float64Array(24 * elements.length);
  let filled: number = 0;
  for (const { vertices, stretching: area, warp, weft } of elements) {
    const across: readonly number[] = [-warp[0] - warp[1], warp[0], warp[1]];
    const along: readonly number[] = [-weft[0] - weft[1], weft[0], weft[1]];
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j) {
        if (vertices[i]! < vertices[j]!) continue;
        products[4 * filled] = area * across[i]! * across[j]!;
        products[4 * filled + 1] = area * across[i]! * along[j]!;
        products[4 * filled + 2] = area * along[i]! * across[j]!;
        products[4 * filled + 3] = area * along[i]! * along[j]!;
        bases[filled++] = slotOf(vertices[i]!, vertices[j]!);
      }
  }
  const bend = !fabric.bending
    ? undefined
    : flat
      ? boundFlatBending()
      : prepareBending();
  const accum: Float64Array = new Float64Array(9 * slots.size);
  const rows: Int32Array = Int32Array.from(slots.keys(), (key) =>
    Math.floor(key / stride),
  );
  const columns: Int32Array = Int32Array.from(
    slots.keys(),
    (key) => key % stride,
  );

  return (xyz, block): void => {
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
      const uu: number = u0 * u0 + u1 * u1 + u2 * u2;
      const vv: number = v0 * v0 + v1 * v1 + v2 * v2;
      const uv: number = u0 * v0 + u1 * v1 + u2 * v2;
      let s: number = yarnStress(fabric.warp, uu);
      let t: number = yarnStress(fabric.weft, vv);
      let g: number = fabric.shear * uv;
      moduli[0] = fabric.warp;
      moduli[1] = 0;
      moduli[2] = 0;
      moduli[3] = fabric.weft;
      moduli[4] = 0;
      moduli[5] = fabric.shear;
      if (limit && strainPenalty(limit, uu + loads[3 * index]!, vv + loads[3 * index + 1]!,
        uv + loads[3 * index + 2]!, stress) > 0) {
        s += stress[0]!;
        t += stress[1]!;
        g += stress[2]!;
        measureStrainCurvature(limit, stress, moduli);
      }
      const nx: number = u1 * v2 - u2 * v1;
      const ny: number = u2 * v0 - u0 * v2;
      const nz: number = u0 * v1 - u1 * v0;
      const square: number = nx * nx + ny * ny + nz * nz;
      if (square < packed[index]! * packed[index]! && square > 0) {
        packingPenalty(
          packed[index]!,
          Math.max(fabric.warp, fabric.weft),
          square,
          stress,
        );
        const push: number = -stress[0]!;
        const rise: number = stress[1]!;
        s -= push * vv;
        t -= push * uu;
        g += push * uv;
        // Of the part that follows the push, a shrinking warp beside a growing weft stays.
        moduli[0]! += rise * vv * vv + push;
        moduli[1]! += rise * uu * vv - push;
        moduli[2]! -= rise * vv * uv;
        moduli[3]! += rise * uu * uu + push;
        moduli[4]! -= rise * uu * uv;
        moduli[5]! += rise * uv * uv + push;
      }
      // Keep the tensile part of the stress.
      if (s < 0 || t < 0 || s * t < g * g) {
        const mean: number = (s + t) / 2;
        const radius: number = Math.sqrt((s - t) * (s - t) / 4 + g * g);
        const high: number = mean + radius;
        if (high <= 0) {
          s = 0;
          t = 0;
          g = 0;
        } else {
          // The lesser stress is not positive here, so its projector leaves.
          const share: number = high / (2 * radius);
          s = share * (s - mean + radius);
          t = share * (t - mean + radius);
          g = share * g;
        }
      }
      const d11: number = moduli[0]!;
      const d12: number = moduli[1]!;
      const d13: number = moduli[2]!;
      const d22: number = moduli[3]!;
      const d23: number = moduli[4]!;
      const d33: number = moduli[5]!;
      for (let p: number = 6 * index; p < 6 * index + 6; ++p) {
        const ww: number = products[4 * p]!;
        const wf: number = products[4 * p + 1]!;
        const fw: number = products[4 * p + 2]!;
        const ff: number = products[4 * p + 3]!;
        const same: number = s * ww + g * (wf + fw) + t * ff;
        const kuu: number = d11 * ww + d13 * (wf + fw) + d33 * ff;
        const kuv: number = d12 * wf + d13 * ww + d23 * ff + d33 * fw;
        const kvu: number = d12 * fw + d13 * ww + d23 * ff + d33 * wf;
        const kvv: number = d22 * ff + d23 * (wf + fw) + d33 * ww;
        const p0: number = kuu * u0 + kuv * v0;
        const p1: number = kuu * u1 + kuv * v1;
        const p2: number = kuu * u2 + kuv * v2;
        const q0: number = kvu * u0 + kvv * v0;
        const q1: number = kvu * u1 + kvv * v1;
        const q2: number = kvu * u2 + kvv * v2;
        const base: number = bases[p]!;
        accum[base]! += u0 * p0 + v0 * q0 + same;
        accum[base + 1]! += u0 * p1 + v0 * q1;
        accum[base + 2]! += u0 * p2 + v0 * q2;
        accum[base + 3]! += u1 * p0 + v1 * q0;
        accum[base + 4]! += u1 * p1 + v1 * q1 + same;
        accum[base + 5]! += u1 * p2 + v1 * q2;
        accum[base + 6]! += u2 * p0 + v2 * q0;
        accum[base + 7]! += u2 * p1 + v2 * q1;
        accum[base + 8]! += u2 * p2 + v2 * q2 + same;
      }
    }
    bend?.(xyz);
    for (
      let slot: number = 0, base: number = 0;
      slot < rows.length;
      ++slot, base += 9
    ) {
      for (let k: number = 0; k < 9; ++k) emitted[k] = accum[base + k]!;
      block(rows[slot]!, columns[slot]!, emitted);
    }
  };

  /** Each particle's bending stiffness on the flat sheet. */
  function boundFlatBending(): () => void {
    const bounds: Float64Array = new Float64Array(stride);
    curvature.forEach((weights, face) => {
      const modes: Map<number, [number, number, number]> = new Map();
      for (const { bend, xx, xy, yy } of weights) {
        const { vertices, levers } = bends[bend]!;
        vertices.forEach((v, i) => {
          const mode = modes.get(v) ?? [0, 0, 0];
          mode[0] += xx * levers[i]!;
          mode[1] += Math.SQRT2 * xy * levers[i]!;
          mode[2] += yy * levers[i]!;
          modes.set(v, mode);
        });
      }
      for (const [v, [a, b, c]] of modes)
        bounds[v]! += fabric.bending * elements[face]!.folding * (a * a + b * b + c * c);
    });
    const places: Int32Array = Int32Array.from(bounds, (_, v) => slotOf(v, v));
    return (): void => {
      for (let v: number = 0; v < stride; ++v) {
        accum[places[v]!]! += bounds[v]!;
        accum[places[v]! + 4]! += bounds[v]!;
        accum[places[v]! + 8]! += bounds[v]!;
      }
    };
  }

  /** The outer products of each face's curvature derivatives. */
  function prepareBending(): (xyz: Float64Array) => void {
    const slopes: Float64Array = new Float64Array(12 * bends.length);
    const scratch: Float64Array = new Float64Array(12);
    const supports = curvature.map((weights, face) => {
      // In descending order no block lies above the diagonal.
      const vertices: number[] = [...new Set(weights.flatMap(({ bend }) => bends[bend]!.vertices))]
        .sort((a, b) => b - a);
      return {
        size: vertices.length,
        stiffness: fabric.bending * elements[face]!.folding,
        rows: weights.map(({ bend, xx, xy, yy }) => ({
          bend, parts: [xx, Math.SQRT2 * xy, yy] as const,
          places: bends[bend]!.vertices.map((v) => vertices.indexOf(v)),
        })),
        bases: vertices.flatMap((row, i) => vertices.slice(i).map((column) => slotOf(row, column))),
      };
    });
    const modes: Float64Array = new Float64Array(
      9 * supports.reduce((most, { size }) => Math.max(most, size), 0),
    );
    return (xyz): void => {
      for (let i: number = 0; i < bends.length; ++i) {
        const result: ArrayLike<number> | null = bends[i]!.gradient(
          xyz,
          scratch,
        );
        for (let k: number = 0; k < 12; ++k)
          slopes[12 * i +
          k] = result === null ? 0 : result[k]!;
      }
      for (let face: number = 0; face < supports.length; ++face) {
        const { size, stiffness, rows, bases } = supports[face]!;
        modes.fill(0, 0, 9 * size);
        for (let r: number = 0; r < rows.length; ++r) {
          const { bend, parts, places } = rows[r]!;
          for (let i: number = 0; i < 4; ++i)
            for (let m: number = 0; m < 3; ++m) {
              const at: number = 9 * places[i]! + 3 * m;
              for (let k: number = 0; k < 3; ++k)
                modes[at +
                k]! += parts[m]! * slopes[12 * bend +
                3 * i +
                k]!;
            }
        }
        let at: number = 0;
        for (let i: number = 0; i < size; ++i)
          for (let j: number = i; j < size; ++j) {
            const base: number = bases[at++]!;
            for (let m: number = 0; m < 9; m += 3) {
              const x: number = stiffness * modes[9 * i + m]!;
              const y: number = stiffness * modes[9 * i + m + 1]!;
              const z: number = stiffness * modes[9 * i + m + 2]!;
              const a: number = modes[9 * j + m]!;
              const b: number = modes[9 * j + m + 1]!;
              const c: number = modes[9 * j + m + 2]!;
              accum[base]! += x * a;
              accum[base + 1]! += x * b;
              accum[base + 2]! += x * c;
              accum[base + 3]! += y * a;
              accum[base + 4]! += y * b;
              accum[base + 5]! += y * c;
              accum[base + 6]! += z * a;
              accum[base + 7]! += z * b;
              accum[base + 8]! += z * c;
            }
          }
      }
    };
  }
}
