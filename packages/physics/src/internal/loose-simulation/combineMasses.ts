import { turnInertia } from "../free-flight/turnInertia";
import { readPoint } from "../influence/readPoint";
import type { IBodyMass } from "./IBodyMass";

/**
 * Add the masses of links that stand against each other.
 *
 * An inertia about another centre is greater by the mass times the squared distance across each
 * axis (Steiner).
 *
 * @param parts Each with the frame in which it is given, in the axes of the whole.
 */
export function combineMasses(
  parts: readonly (IBodyMass & { readonly frame: Float64Array })[],
): IBodyMass {
  // The first link stands in the axes of the whole, so alone it is the whole.
  if (parts.length === 1)
    return { mass: parts[0].mass, centre: parts[0].centre, inertia: parts[0].inertia };
  const mass: number = parts.reduce((sum, one) => sum + one.mass, 0);
  const places: readonly (readonly number[])[] = parts.map(
    ({ frame, centre }) => readPoint(frame, 0, centre),
  );
  const middle: readonly number[] = [0, 1, 2].map((axis) => (mass > 0
    ? parts.reduce((sum, one, part) => sum + one.mass * places[part][axis], 0) / mass
    : 0));
  const inertia: Float64Array = new Float64Array(6);
  for (const [part, { mass: own, inertia: about, frame }] of parts.entries()) {
    const [x, y, z]: readonly number[] = places[part].map(
      (value, axis) => value - middle[axis],
    );
    const turned: Float64Array = turnInertia(about, 0, frame.subarray(3, 12));
    const moved: readonly number[] = [
      y * y + z * z,
      z * z + x * x,
      x * x + y * y,
      -y * z,
      -z * x,
      -x * y,
    ];
    for (let k: number = 0; k < 6; ++k)
      inertia[k] += turned[k] + own * moved[k];
  }
  return {
    mass,
    centre: { x: middle[0], y: middle[1], z: middle[2] },
    inertia,
  };
}
