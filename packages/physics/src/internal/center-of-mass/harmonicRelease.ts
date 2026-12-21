import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsBalance } from "../../operations/AutoMoviePhysicsBalance";
import { freeFallTime } from "../projectile-flight/freeFallTime";
import { resolveCenterOfMassFrequency } from "./resolveCenterOfMassFrequency";

/**
 * Release at the bottom of a pendulum swing starting from rest.
 *
 * Energy conservation gives the bottom speed `2 * sqrt(g * L) * sin(|A| / 2)`
 * without subtractive cancellation at small amplitudes `A = atan2(|ahead|, above)`.
 * The exact quarter-period is `K(sin(|A| / 2)) / omega`, where the complete
 * elliptic integral of the first kind `K(k)` is evaluated by Gauss's
 * arithmetic-geometric mean (DLMF §19.8.1; Abramowitz & Stegun §17.6; verified
 * against SciPy e29dcb6 `scipy/special/tests/data/local/ellipkm1.txt`).
 * The ensuing horizontal launch falls under standard gravity.
 */
export function harmonicRelease(
  ahead: number,
  above: number,
  drop: number,
): AutoMoviePhysicsBalance.IRelease {
  if (above <= 0)
    throw new RangeError("The pivot must be above the suspended point.");
  if (drop < 0)
    throw new RangeError("The fall distance must be nonnegative.");
  const length: number = Math.hypot(ahead, above);
  // Detect this operation's own overflow.
  if (length <= 0 || AutoMovieGeometryMath.overflowsBinary64(length))
    throw new RangeError("The swing length is outside the numerical range.");
  const omega: number = resolveCenterOfMassFrequency(length);
  const halfAngle: number = Math.atan2(Math.abs(ahead), above) / 2;
  let a: number = 1;
  let b: number = Math.cos(halfAngle);
  while (Math.abs(a - b) > Number.EPSILON * a) {
    const nextA: number = (a + b) / 2;
    b = Math.sqrt(a * b);
    a = nextA;
  }
  const release: number = Math.PI / (2 * omega * a);
  const air: number = freeFallTime(drop);
  const sign: number = ahead === 0 ? 0 : ahead < 0 ? -1 : 1;
  const speed: number = sign * 2 * length * omega * Math.sin(halfAngle);
  const distance: number = speed * air;
  const below: number = length + drop;
  // Detect this operation's own overflow.
  if (
    release <= 0 ||
    AutoMovieGeometryMath.overflowsBinary64(release) ||
    AutoMovieGeometryMath.overflowsBinary64(air) ||
    AutoMovieGeometryMath.overflowsBinary64(distance) ||
    AutoMovieGeometryMath.overflowsBinary64(below)
  )
    throw new RangeError("The swing landing is outside the numerical range.");
  return { release, air, distance, below };
}
