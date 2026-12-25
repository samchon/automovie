/** Add a force to a point, times a factor. */
export function addForce(
  forces: Float64Array,
  point: number,
  force: ArrayLike<number>,
  factor: number,
): void {
  forces[3 * point] += factor * force[0];
  forces[3 * point + 1] += factor * force[1];
  forces[3 * point + 2] += factor * force[2];
}
