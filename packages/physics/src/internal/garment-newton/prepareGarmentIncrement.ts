import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IGarmentTerm } from "./IGarmentTerm";

/**
 * The energy of one implicit Euler step without its contacts: inertia, the squared
 * interval times the elastic energy, and any further terms.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/IMPLICIT_EULER.h`,
 * `Compute_IncPotential`, `Compute_IncPotential_Gradient` and
 * `Compute_IncPotential_Hessian`.
 */
export function prepareGarmentIncrement(props: {
  potential: Fabric.IPotential;
  /** Packed cloth positions, read at every call. */
  cloth: Float64Array;
  /** Kilograms per cloth particle. */
  masses: readonly number[];
  /** Marks each particle that something holds with 1. */
  still: Uint8Array;
  /** Seconds per step. */
  interval: number;
  /** Add a block on or below the diagonal of the tangent. */
  add: (row: number, column: number, values: Float64Array) => void;
}): {
  /** Where inertia and weight alone would take each cloth particle, written by the caller. */
  free: Float64Array;
  /** Energy at the current positions, or null once a face collapses. */
  energy: (terms: readonly IGarmentTerm[]) => number | null;
  /** Write the gradient, zero at each held particle, or return false once a face collapses. */
  force: (terms: readonly IGarmentTerm[], gradient: Float64Array) => boolean;
  /**
   * Add the tangent. A relaxing step may use the fabric's cheaper one. Return false
   * when the fabric's is not positive semidefinite.
   */
  stiffen: (terms: readonly IGarmentTerm[], relaxing: boolean) => boolean;
} {
  const { potential, cloth, masses, still, interval, add } = props;
  const count: number = masses.length;
  const size: number = 3 * count;
  const square: number = interval * interval;
  const free: Float64Array = new Float64Array(size);
  const elastic: Float64Array = new Float64Array(size);
  const block: Float64Array = new Float64Array(9);
  const addElastic = (row: number, column: number, values: Float64Array): void => {
    for (let i: number = 0; i < 9; ++i) block[i] = square * values[i]!;
    add(row, column, block);
  };
  return {
    free,
    energy: (terms): number | null => {
      const response = potential.energy(cloth);
      if (!response.success) return null;
      let sum: number = square * (response.value.membrane + response.value.bending);
      for (let i: number = 0; i < count; ++i)
        sum += masses[i]! / 2 * ((cloth[3 * i]! - free[3 * i]!) ** 2 +
          (cloth[3 * i + 1]! - free[3 * i + 1]!) ** 2 + (cloth[3 * i + 2]! - free[3 * i + 2]!) ** 2);
      for (const term of terms) sum += term.energy();
      return sum;
    },
    force: (terms, gradient): boolean => {
      if (!potential.evaluate(cloth, elastic).success) return false;
      for (let p: number = 0; p < count; ++p) {
        const m: number = masses[p]!;
        const b: number = 3 * p;
        gradient[b] = square * elastic[b]! + m * (cloth[b]! - free[b]!);
        gradient[b + 1] = square * elastic[b + 1]! + m * (cloth[b + 1]! - free[b + 1]!);
        gradient[b + 2] = square * elastic[b + 2]! + m * (cloth[b + 2]! - free[b + 2]!);
      }
      for (const term of terms) term.force(gradient);
      for (let p: number = 0; p < count; ++p) if (still[p]) gradient.fill(0, 3 * p, 3 * p + 3);
      return true;
    },
    stiffen: (terms, relaxing): boolean => {
      block.fill(0);
      for (let i: number = 0; i < count; ++i) {
        const m: number = masses[i]!;
        block[0] = m;
        block[4] = m;
        block[8] = m;
        add(i, i, block);
      }
      for (const term of terms) term.stiffen(add);
      return (relaxing && potential.preconditioner ? potential.preconditioner : potential.tangent)(cloth, addElastic);
    },
  };
}
