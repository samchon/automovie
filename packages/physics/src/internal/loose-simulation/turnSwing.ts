import type { ILooseSwing } from "./ILooseSwing";

/**
 * Tell how a movement of a place in one direction grows with a node that only turns it.
 *
 * @param way Six numbers in world axes: three for the way of the place and three for a turn.
 * @returns The growth for each of the three numbers of the node. For a force and a moment in place of
 *   the way it is what the node receives.
 */
export function turnSwing(
  { turn, arm: [x, y, z] }: ILooseSwing,
  [a, b, c, d, e, f]: readonly number[],
): readonly [number, number, number] {
  const [u, v, w]: readonly [number, number, number] = [
    d + y * c - z * b,
    e + z * a - x * c,
    f + x * b - y * a,
  ];
  return [
    turn[0] * u + turn[3] * v + turn[6] * w,
    turn[1] * u + turn[4] * v + turn[7] * w,
    turn[2] * u + turn[5] * v + turn[8] * w,
  ];
}
