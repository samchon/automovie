import type { IGarmentTerm } from "./IGarmentTerm";

/**
 * Springs of no length between pairs of particles.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/STITCH.h`,
 * `Compute_Stitch_Energy`, its gradient and its Hessian.
 *
 * @param stiffness Stiffness of one pair in the step's energy.
 */
export function tieGarmentParticles(
  positions: Float64Array,
  pairs: readonly (readonly [number, number])[],
  stiffness: (pair: number) => number,
): IGarmentTerm {
  const block: Float64Array = new Float64Array(9);
  const len: number = pairs.length;
  return {
    energy: (): number => {
      let sum: number = 0;
      for (let i: number = 0; i < len; ++i) {
        const pair = pairs[i]!;
        const a3: number = 3 * pair[0];
        const b3: number = 3 * pair[1];
        const halfK: number = stiffness(i) / 2;
        const dx: number = positions[a3]! - positions[b3]!;
        const dy: number = positions[a3 + 1]! - positions[b3 + 1]!;
        const dz: number = positions[a3 + 2]! - positions[b3 + 2]!;
        sum += halfK * (dx * dx);
        sum += halfK * (dy * dy);
        sum += halfK * (dz * dz);
      }
      return sum;
    },
    force: (gradient): void => {
      for (let i: number = 0; i < len; ++i) {
        const pair = pairs[i]!;
        const a3: number = 3 * pair[0];
        const b3: number = 3 * pair[1];
        const k: number = stiffness(i);
        const sx: number = k * (positions[a3]! - positions[b3]!);
        const sy: number = k * (positions[a3 + 1]! - positions[b3 + 1]!);
        const sz: number = k * (positions[a3 + 2]! - positions[b3 + 2]!);
        gradient[a3]! += sx;
        gradient[b3]! -= sx;
        gradient[a3 + 1]! += sy;
        gradient[b3 + 1]! -= sy;
        gradient[a3 + 2]! += sz;
        gradient[b3 + 2]! -= sz;
      }
    },
    stiffen: (add): void => {
      for (let i: number = 0; i < len; ++i) {
        const pair = pairs[i]!;
        const a: number = pair[0];
        const b: number = pair[1];
        const k: number = stiffness(i);
        block[0] = k;
        block[4] = k;
        block[8] = k;
        add(a, a, block);
        add(b, b, block);
        block[0] = -k;
        block[4] = -k;
        block[8] = -k;
        add(a > b ? a : b, a < b ? a : b, block);
      }
    },
  };
}
