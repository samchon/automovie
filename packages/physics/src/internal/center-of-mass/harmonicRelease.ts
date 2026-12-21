import type { AutoMoviePhysicsBalance } from "../../operations/AutoMoviePhysicsBalance";
import { freeFallTime } from "../projectile-flight/freeFallTime";
import { resolveCenterOfMassFrequency } from "./resolveCenterOfMassFrequency";

/**
 * Release at the bottom of a prescribed harmonic swing starting at rest.
 *
 * The angle follows A cos(omega t). The first bottom crossing occurs at
 * pi / (2 omega) with speed length times A times omega. Use the same
 * frequency scale as resolveCenterOfMassFrequency. This is the linear law
 * in OpenStax University Physics vol. 1, section 15.4.
 * The ensuing horizontal launch falls under standard gravity.
 */
export function harmonicRelease(
  ahead: number,
  above: number,
  drop: number,
): AutoMoviePhysicsBalance.IRelease {
  if (!(Number.isFinite(ahead) && above > 0 && Number.isFinite(above)))
    throw new RangeError("The pivot must be above the suspended point.");
  const length: number = Math.hypot(ahead, above);
  const omega: number = resolveCenterOfMassFrequency(length);
  const release: number = Math.PI / (2 * omega);
  const air: number = freeFallTime(drop);
  const distance: number = length * Math.atan2(ahead, above) * omega * air;
  const below: number = length + drop;
  if (!(Number.isFinite(distance) && Number.isFinite(below) && release > 0))
    throw new RangeError("The swing landing is outside the numerical range.");
  return { release, air, distance, below };
}
