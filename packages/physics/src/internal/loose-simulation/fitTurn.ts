import { multiplyTurns } from "./multiplyTurns";
import { turnAbout } from "./turnAbout";
import { turnVectorBy } from "./turnVectorBy";

/** Most rounds until the turn is found. Each leaves a small share of the miss. */
const ROUNDS: number = 64;

/** Radians below which the turn is found. */
const FITS: number = 1 / 1_073_741_824;

/**
 * Find the turn that brings some points of a shape nearest to their places.
 *
 * @param from Places on the shape, three numbers for each point.
 * @param to Places in the world.
 * @param turn A turn from which the search begins.
 * @returns A unit quaternion.
 * @reference Müller, Bender, Chentanez and Macklin, A robust method to extract the rotational
 *   part of deformations, Motion in Games 2016.
 */
export function fitTurn(
  from: Float64Array,
  to: Float64Array,
  turn: readonly number[],
): readonly number[] {
  const count: number = from.length / 3;
  const [then, now]: readonly (readonly number[])[] = [from, to].map((all) => {
    const sum: [number, number, number] = [0, 0, 0];
    for (const [k, value] of all.entries()) sum[k % 3] += value / count;
    return sum;
  });
  // The columns of the sum of the products of both places.
  const sums: readonly number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let point: number = 0; point < count; ++point)
    for (let column: number = 0; column < 3; ++column)
      for (let row: number = 0; row < 3; ++row)
        sums[column][row] += (to[3 * point +
        row] -
        now[row]) * (from[3 * point +
        column] -
        then[column]);
  let found: readonly number[] = turn;
  for (let round: number = 0; round < ROUNDS; ++round) {
    let fits: number = 0;
    const miss: [number, number, number] = [0, 0, 0];
    for (const [k, axis] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]].entries()) {
      const [x, y, z] = turnVectorBy(found, axis);
      const [u, v, w] = sums[k];
      fits += x * u + y * v + z * w;
      miss[0] += y * w - z * v;
      miss[1] += z * u - x * w;
      miss[2] += x * v - y * u;
    }
    const size: number = Math.abs(fits);
    if (!(size > 0)) break;
    const [x, y, z]: readonly number[] = miss.map((value) => value / size);
    found = multiplyTurns(turnAbout(x, y, z), found);
    if (x * x + y * y + z * z <= FITS * FITS) break;
  }
  return found;
}
