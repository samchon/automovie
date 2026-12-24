import { AutoMovieGeometryEllipticFunctions as Elliptic } from "@automovie/geometry";

import { resolveCenterOfMassFrequency } from "../center-of-mass/resolveCenterOfMassFrequency";
import type { IPendulum } from "./IPendulum";
import type { IPendulumProps } from "./IPendulumProps";
import { incompleteFirstKind } from "./incompleteFirstKind";

/**
 * Prepare the exact undamped swing of a rigid body about a fixed level axis.
 *
 * With `w = sqrt(g / length)`, energy fixes the modulus
 * `k² = sin²(angle / 2) + (rate / 2 w)²`. Below one the body swings:
 * `sin(angle / 2) = k sn(u)`, `cos(angle / 2) = dn(u)` and
 * `rate = 2 k w cn(u)` with `u` advancing at `w` (DLMF 22.19(i)). Above one it
 * goes over the top: `angle / 2 = am(v | 1 / k²)` with `v` advancing at `k w`.
 *
 * @returns The swing, or null for a body whose energy just reaches the upright
 *   position, which has no period.
 */
export function preparePendulum(
  { length, angle, rate }: IPendulumProps,
): IPendulum | null {
  const frequency: number = resolveCenterOfMassFrequency(length);
  const raised: number = Math.sin(angle / 2);
  const driven: number = rate / (2 * frequency);
  const modulus: number = Math.hypot(raised, driven);
  if (modulus === 1) return null;
  if (modulus < 1) {
    const m: number = modulus * modulus;
    const quarter: number = Elliptic.firstKind(1 - m);
    const jacobi = Elliptic.prepareJacobi(m);
    const start: number = incompleteFirstKind(Math.atan2(raised, driven), m);
    const passed: number = Math.floor(start / (2 * quarter));
    return {
      amplitude: 2 * Math.asin(modulus),
      period: (4 * quarter) / frequency,
      bottom: (pass) => (2 * quarter * (passed + pass) - start) / frequency,
      at(second) {
        const { sn, cn, dn } = jacobi(start + frequency * second);
        return {
          angle: 2 * Math.atan2(modulus * sn, dn),
          rate: 2 * modulus * frequency * cn,
        };
      },
    };
  }
  const sense: number = Math.sign(rate);
  const m: number = 1 / (modulus * modulus);
  const quarter: number = Elliptic.firstKind(1 - m);
  const jacobi = Elliptic.prepareJacobi(m);
  const start: number = incompleteFirstKind((sense * angle) / 2, m);
  const passed: number = Math.floor(start / (2 * quarter));
  const speed: number = modulus * frequency;
  return {
    amplitude: null,
    period: (2 * quarter) / speed,
    bottom: (pass) => (2 * quarter * (passed + pass) - start) / speed,
    at(second) {
      const { phi, dn } = jacobi(start + speed * second);
      return { angle: 2 * sense * phi, rate: 2 * sense * speed * dn };
    },
  };
}
