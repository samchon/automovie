import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import { measureProperty } from "../findings/measureProperty";

/**
 * Viscous torsional damping coefficient `c = 2 ζ √(k J)` for a single-degree-
 * of-freedom rotational spring-inertia mode.
 *
 * @reference Rao, Mechanical Vibrations, 6th ed., Pearson, Ch. 2: critical
 *   viscous damping `c_c = 2 √(k J)` of a single-degree-of-freedom oscillator.
 */
export function criticalHingeDamping(
  props: AutoMoviePhysicsBeamMechanics.ICriticalDampingProps,
): IAutoMovieStagingResult<number> {
  const { stiffness, inertia, damping } = props;
  if (stiffness > 0 && stiffness < Infinity && inertia > 0 && inertia < Infinity) {
    if (damping === 0) return { success: true, value: 0 };
    if (damping > 0 && damping < Infinity) {
      const value: number = dampingOf(stiffness, inertia, damping);
      if (value > 0 && value < Infinity) return { success: true, value };
    }
  }
  return measureProperty(
    "AutoMoviePhysicsBeamMechanics.criticalDamping",
    [
      ["stiffness", stiffness, "N·m/rad", "positive"],
      ["inertia", inertia, "kg·m²", "positive"],
      ["damping", damping, "ratio", "nonnegative"],
    ],
    () => dampingOf(stiffness, inertia, damping),
  );
}

function dampingOf(
  stiffness: number,
  inertia: number,
  damping: number,
): number {
  // Split √(k J) = √k · √J and multiply largest by smallest first so extreme
  // exponents (e.g. k = J = 1e200 or 1e-200) neither overflow nor underflow.
  if (damping === 0) return 0;
  const rootStiffness: number = Math.sqrt(stiffness);
  const rootInertia: number = Math.sqrt(inertia);
  let lo: number = damping;
  let mid: number = rootStiffness;
  let hi: number = rootInertia;
  if (lo > mid) [lo, mid] = [mid, lo];
  if (mid > hi) [mid, hi] = [hi, mid];
  if (lo > mid) [lo, mid] = [mid, lo];
  return 2 * (hi * lo * mid);
}
