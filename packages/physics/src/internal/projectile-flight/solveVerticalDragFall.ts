import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as MathOps,
} from "@automovie/geometry";

import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import type { IVerticalDragFallResult } from "./IVerticalDragFallResult";

/**
 * Solve exact 1-D vertical flight under standard gravity and quadratic air drag
 * (`w' = g - k w |w|`, `k = (rho / 2) * area / mass`), switching analytically
 * from `tan` ascent to `tanh` descent at apex, including superterminal exits.
 *
 * Source: `google-deepmind/mujoco@da8449a12f` (Apache-2.0),
 * `src/engine/engine_passive.c:1551-1563` and
 * `test/engine/engine_passive_test.cc:236-300`.
 */
export function solveVerticalDragFall(
  height: number,
  upward: number,
  area: number,
  mass: number,
  gravity: number = Gravity.STANDARD,
  airDensity: number = AIR_DENSITY,
): IVerticalDragFallResult | null {
  if (height <= 0 || area <= 0 || mass <= 0 || gravity <= 0 || airDensity <= 0)
    return null;
  const coefficient: number = ((airDensity / 2) * area) / mass;
  if (coefficient <= 0) return null;
  const terminal: number = Math.sqrt(gravity) / Math.sqrt(coefficient);
  const rate: number = gravity / terminal;
  const ratio: number = Math.max(0, upward) / terminal;
  const ascent: number = Math.atan(ratio) / rate;
  const rise: number =
    (ratio <= 1 ? Math.log1p(ratio * ratio) / 2 : Math.log(Math.hypot(1, ratio))) /
    coefficient;
  const initial: number = Math.max(0, -upward) / terminal;
  // exp(k * drop) = cosh(rate * t) + initial * sinh(rate * t); scale by exp(-k * drop).
  const distance: number = coefficient * (height + rise);
  const decay: number = Math.exp(-distance);
  const square: number = -Math.expm1(-2 * distance);
  const scaled: number = initial * decay;
  const final: number = Math.hypot(Math.sqrt(square), scaled);
  const numerator: number = -Math.expm1(-distance) + square / (final + scaled);
  const excess: number = numerator / (decay + scaled);
  // Detects arithmetic overflow in the exponential-ratio quotient before log1p.
  const elapsed: number = !MathOps.overflowsBinary64(excess)
    ? Math.log1p(excess)
    : distance + Math.log(numerator) - Math.log1p(initial);
  const seconds: number = ascent + elapsed / rate;
  const speed: number = terminal * final;
  // Detects arithmetic overflow in the closed-form vertical drag derivation.
  if (
    MathOps.overflowsBinary64(final + scaled) ||
    MathOps.overflowsBinary64(
      coefficient + terminal + rise + speed + seconds + initial + rate,
    )
  )
    return null;
  if (
    terminal <= 0 ||
    distance <= 0 ||
    seconds <= ascent ||
    speed <= 0 ||
    (upward > 0 && (rise <= 0 || ascent <= 0))
  )
    return null;
  return {
    seconds,
    drag: { terminal, coefficient, rise, ascent },
  };
}
