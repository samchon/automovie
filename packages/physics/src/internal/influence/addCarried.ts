/**
 * Add the mass of one solid that moves along to the mass about the origin of the root, and
 * the momentum of a given movement.
 *
 * @param lever From the root to the middle of the solid, world axes, metres.
 * @param axes World axes of the solid as the columns of a rotation.
 * @param follows Kilograms along each of them.
 * @param turns Moments of inertia about each, kg m².
 * @param speed Speed that is given beside that of the root, metres per second.
 * @param turning Turning that is given likewise, radians per second.
 * @param mass Takes 36 numbers row by row, or `null`.
 * @param driven Takes six numbers, or `null`.
 */
export function addCarried(
  lever: readonly [number, number, number],
  axes: Float64Array,
  follows: readonly number[],
  turns: readonly number[],
  speed: readonly number[],
  turning: readonly number[],
  mass: Float64Array | null,
  driven: Float64Array | null,
): void {
  const [x, y, z] = lever;
  for (let axis: number = 0; axis < 3; ++axis) {
    const [ax, ay, az]: [number, number, number] = [
      axes[axis],
      axes[3 + axis],
      axes[6 + axis],
    ];
    // A way along this axis meets a turning about the root by the lever across it.
    const row: readonly number[] = [
      ax,
      ay,
      az,
      y * az - z * ay,
      z * ax - x * az,
      x * ay - y * ax,
    ];
    const spin: readonly number[] = [0, 0, 0, ax, ay, az];
    const way: number = follows[axis] *
      (ax * speed[0] +
      ay * speed[1] +
      az * speed[2]);
    const turn: number = turns[axis] *
      (ax * turning[0] +
      ay * turning[1] +
      az * turning[2]);
    for (let i: number = 0; i < 6; ++i) {
      if (driven) driven[i] += way * row[i] + turn * spin[i];
      if (mass)
        for (let j: number = 0; j < 6; ++j)
        mass[6 * i +
        j] += follows[axis] * row[i] * row[j] + turns[axis] * spin[i] * spin[j];
    }
  }
}
