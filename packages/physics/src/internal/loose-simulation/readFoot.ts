import type { ILooseCase } from "./ILooseCase";
import type { ILooseFoot } from "./ILooseFoot";
import { shareNearest } from "./shareNearest";

/**
 * Read where a point or a piece of a cord is nearest to a piece.
 *
 * Two pieces whose middles cross lie on no side of each other. They then part across both.
 *
 * @param a Number of the point, or that of the piece behind all points.
 * @param b Number of the other piece.
 * @param places Places of all points, three numbers each.
 * @param given Shares at which both are held together, or absent for the nearest places.
 */
export function readFoot(
  { masses, pieces }: Pick<ILooseCase, "masses" | "pieces">,
  a: number,
  b: number,
  places: Float64Array,
  given?: readonly [number, number],
): ILooseFoot {
  function placeOf(point: number): readonly [number, number, number] {
    return [places[3 * point], places[3 * point + 1], places[3 * point + 2]];
  }
  const own: readonly number[] = a < masses.length
    ? [a]
    : [pieces[2 * (a - masses.length)], pieces[2 * (a - masses.length) + 1]];
  const [c, d]: [number, number] = [pieces[2 * b], pieces[2 * b + 1]];
  const [from, to]: readonly (readonly [number, number, number])[] = [
    placeOf(c),
    placeOf(d),
  ];
  const lines: readonly [number, number, number] = [
    to[0] - from[0],
    to[1] - from[1],
    to[2] - from[2],
  ];
  let feet: readonly [number, number];
  if (given) feet = given;
  else if (own.length > 1)
    feet = shareNearest(placeOf(own[0]), placeOf(own[1]), from, to);
  else {
    const [x, y, z] = placeOf(a);
    const along: number = (x -
      from[0]) * lines[0] +
      (y -
      from[1]) * lines[1] +
      (z -
      from[2]) * lines[2];
    feet =
      [0, Math.min(1, Math.max(0, along / (lines[0] * lines[0] + lines[1] * lines[1] + lines[2] * lines[2])))];
  }
  const points: readonly number[] = [...own, c, d];
  const shares: readonly number[] = [
    ...(own.length > 1 ? [1 - feet[0], feet[0]] : [1]),
    feet[1] - 1,
    -feet[1],
  ];
  const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) =>
    points.reduce(
      (sum, point, k) => sum + shares[k] * places[3 * point + axis],
      0,
    ),
  );
  const length: number = Math.sqrt(x * x + y * y + z * z);
  let up: readonly [number, number, number] = [
    x / length,
    y / length,
    z / length,
  ];
  if (length === 0) {
    const ends: readonly (readonly [number, number, number])[] = own.map(
      placeOf,
    );
    // Across both, and for a point across the piece and the axis that is farthest from it.
    const least: number = lines.reduce(
      (best, value, axis) => (Math.abs(value) < Math.abs(lines[best])
        ? axis
        : best),
      0,
    );
    const [u, v, w]: readonly number[] = own.length > 1
      ? [0, 1, 2].map((axis) => ends[1][axis] - ends[0][axis])
      : [0, 1, 2].map((axis) => Number(axis === least));
    const across: readonly number[] = [
      v * lines[2] - w * lines[1],
      w * lines[0] - u * lines[2],
      u * lines[1] - v * lines[0],
    ];
    const size: number = Math.sqrt(
      across[0] * across[0] + across[1] * across[1] + across[2] * across[2],
    );
    up =
      size > 0 ? [across[0] / size, across[1] / size, across[2] / size] : [0, 1, 0];
  }
  return { feet, points, shares, way: [x, y, z], length, up };
}
