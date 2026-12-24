import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import { solveDense } from "../free-flight/solveDense";

/** Share of its inertia that a line of points gets about itself, so that it has a turn. */
const LEAST: number = 1 / 1_073_741_824;

/**
 * Take from the speeds of a piece of matter the share that its own damping loses in a step.
 *
 * Only what is no movement of the piece as a whole is lost, so its fall and its swing stay.
 *
 * @param damping Share of a speed that is lost in a second.
 * @param points The points that hang together.
 * @param led Whether each point is led. Such a point counts and keeps its speed.
 */
export function dampPoints(
  damping: number,
  points: readonly number[],
  masses: Float64Array,
  led: readonly boolean[],
  places: Float64Array,
  speeds: Float64Array,
  length: number,
): void {
  if (damping === 0) return;
  let mass: number = 0;
  const centre: number[] = [0, 0, 0];
  const mean: number[] = [0, 0, 0];
  for (const point of points) {
    mass += masses[point];
    for (let axis: number = 0; axis < 3; ++axis) {
      centre[axis] += masses[point] * places[3 * point + axis];
      mean[axis] += masses[point] * speeds[3 * point + axis];
    }
  }
  for (let axis: number = 0; axis < 3; ++axis) {
    centre[axis] /= mass;
    mean[axis] /= mass;
  }
  const inertia: Float64Array = new Float64Array(9);
  const turning: Float64Array = new Float64Array(3);
  for (const point of points) {
    const [x, y, z]: readonly number[] = centre.map(
      (one, axis) => places[3 * point + axis] - one,
    );
    const [u, v, w]: readonly number[] = mean.map(
      (one, axis) => speeds[3 * point + axis] - one,
    );
    const own: number = masses[point];
    const square: number = x * x + y * y + z * z;
    const rows: readonly number[] = [
      square - x * x,
      -x * y,
      -x * z,
      -y * x,
      square - y * y,
      -y * z,
      -z * x,
      -z * y,
      square - z * z,
    ];
    for (let k: number = 0; k < 9; ++k) inertia[k] += own * rows[k];
    turning[0] += own * (y * w - z * v);
    turning[1] += own * (z * u - x * w);
    turning[2] += own * (x * v - y * u);
  }
  const least: number = LEAST * (inertia[0] + inertia[4] + inertia[8]);
  for (const k of [0, 4, 8]) inertia[k] += least;
  const [a, b, c] = solveDense(inertia, turning);
  const kept: number = Math3.pow(1 - damping, length);
  for (const point of points) {
    if (led[point]) continue;
    const [x, y, z]: readonly number[] = centre.map(
      (one, axis) => places[3 * point + axis] - one,
    );
    const whole: readonly number[] = [
      mean[0] + b * z - c * y,
      mean[1] + c * x - a * z,
      mean[2] + a * y - b * x,
    ];
    for (let axis: number = 0; axis < 3; ++axis) {
      const at: number = 3 * point + axis;
      speeds[at] = whole[axis] + kept * (speeds[at] - whole[axis]);
    }
  }
}
