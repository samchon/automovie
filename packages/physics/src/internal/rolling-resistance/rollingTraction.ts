import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsRollingResistance } from "../../services/AutoMoviePhysicsRollingResistance";
import { createFinding } from "../findings/createFinding";

const POW2_54: number = AutoMovieGeometryMath.pow(2, 54);
const POW2_1022: number = AutoMovieGeometryMath.pow(2, 1022);
const POW2_NEG1022: number = AutoMovieGeometryMath.pow(2, -1022);

/**
 * Eliminate acceleration from m a = F + T and I a / r = M - T r.
 *
 * Scales inputs by exact binary64 powers of two before forming `m r² + I`
 * and `(m M r - I F) / (m r² + I)` so representable reactions survive
 * intermediate underflow or overflow in `m / (m + I / r²)` or `M / r`.
 */
export function rollingTraction(
  { mass, inertia, radius, force, moment }: AutoMoviePhysicsRollingResistance.ITractionProps,
): IAutoMovieStagingResult<number> {
  if (
    mass > 0 && mass < Infinity &&
    inertia > 0 && inertia < Infinity &&
    radius > 0 && radius < Infinity &&
    force > -Infinity && force < Infinity &&
    moment > -Infinity && moment < Infinity
  ) {
    const [mm, em]: readonly [number, number] = decompose(mass);
    const [mi, ei]: readonly [number, number] = decompose(inertia);
    const [mr, er]: readonly [number, number] = decompose(radius);
    const eA: number = em + 2 * er;
    const eB: number = ei;
    const eDen: number = Math.max(eA, eB);
    const denom: number =
      scalePow2(mm * mr * mr, eA - eDen) + scalePow2(mi, eB - eDen);

    let tMomentMant: number = 0;
    let tMomentExp: number = 0;
    if (moment !== 0) {
      const [mM, eM]: readonly [number, number] = decompose(Math.abs(moment));
      tMomentMant = (moment < 0 ? -1 : 1) * ((mm * mM * mr) / denom);
      tMomentExp = em + eM + er - eDen;
    }

    let tForceMant: number = 0;
    let tForceExp: number = 0;
    if (force !== 0) {
      const [mF, eF]: readonly [number, number] = decompose(Math.abs(force));
      tForceMant = (force < 0 ? 1 : -1) * ((mi * mF) / denom);
      tForceExp = ei + eF - eDen;
    }

    let reaction: number;
    if (tMomentMant === 0) reaction = scalePow2(tForceMant, tForceExp);
    else if (tForceMant === 0) reaction = scalePow2(tMomentMant, tMomentExp);
    else {
      const eNum: number = Math.max(tMomentExp, tForceExp);
      const numMant: number =
        scalePow2(tMomentMant, tMomentExp - eNum) +
        scalePow2(tForceMant, tForceExp - eNum);
      reaction = scalePow2(numMant, eNum);
    }
    if (reaction > -Infinity && reaction < Infinity)
      return { success: true, value: reaction === 0 ? 0 : reaction };
  }
  return {
    success: false, value: null,
    errors: [createFinding(
      "AutoMoviePhysicsRollingResistance.traction", "range", [mass, inertia, radius, force, moment],
      "Positive mass, inertia and radius with finite forces and moments",
      "The given measurements do not determine a representable rolling reaction.",
      "Check the mass, inertia, radius and external loads in SI units.",
    )],
  };
}

/** Decompose a finite positive binary64 value into `[mantissa in [1, 2), base-2 exponent]`. */
function decompose(value: number): readonly [number, number] {
  const scaled: number = value < POW2_NEG1022 ? value * POW2_54 : value;
  const shift: number = value < POW2_NEG1022 ? 54 : 0;
  let exp: number = Math.floor(AutoMovieGeometryMath.log(scaled) / Math.LN2);
  let mant: number = scalePow2(scaled, -exp);
  while (mant >= 2) {
    mant *= 0.5;
    ++exp;
  }
  while (mant < 1) {
    mant *= 2;
    --exp;
  }
  return [mant, exp - shift];
}

/** Multiply by an exact power of two without overflowing or underflowing intermediate factors. */
function scalePow2(value: number, exp: number): number {
  if (value === 0 || exp === 0) return value;
  let out: number = value;
  let left: number = exp;
  while (left > 1022) {
    out *= POW2_1022;
    left -= 1022;
  }
  while (left < -1022) {
    out *= POW2_NEG1022;
    left += 1022;
  }
  return out * AutoMovieGeometryMath.pow(2, left);
}
