/**
 * Find the force of a spring that holds a stuck place and does not ring.
 *
 * Two things that stay together where they touch lose the energy with which they met. So the
 * spring is damped as strongly as it needs to come to rest without a swing.
 *
 * @param way From the held place to the present one, metres.
 * @param last The same at the begin of the step.
 * @param give Metres for each newton.
 * @param mass Kilograms that hang on it.
 * @param length Seconds of the step.
 * @returns The force, and its rise against the way, row by row.
 */
export function pushStuck(
  way: readonly [number, number, number],
  last: readonly number[],
  give: number,
  mass: number,
  length: number,
): { readonly force: [number, number, number]; readonly stiffness: readonly number[] } {
  // Critical damping over the stiffness, in steps.
  const late: number = (2 * Math.sqrt(mass * give)) / length;
  const [x, y, z]: readonly number[] = way.map((value, axis) => -(value + late * (value - last[axis])) / give);
  const rise: number = (1 + late) / give;
  return { force: [x, y, z], stiffness: [rise, 0, 0, 0, rise, 0, 0, 0, rise] };
}
