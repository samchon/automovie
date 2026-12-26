import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IGarmentFaceLimit } from "./IGarmentFaceLimit";

/**
 * Measure how far a face is drawn out over its flat pattern.
 *
 * @returns The greatest and the least length of a material direction over its
 *   flat length, the direction of the greatest on the pattern, and where the
 *   two axes of the pattern lie.
 */
export function measureGarmentStretch(positions: ArrayLike<number>, face: Pick<IGarmentFaceLimit, "corners" | "inverse">): {
  readonly most: number;
  readonly least: number;
  readonly along: readonly [number, number];
  readonly first: readonly [number, number, number];
  readonly second: readonly [number, number, number];
} {
  const { corners: [a, b, c], inverse } = face;
  const column = (
    one: number,
    two: number,
  ): readonly [number, number, number] => {
    const at = (axis: number): number =>
      (positions[3 * b +
        axis]! -
        positions[3 * a +
        axis]!) * one +
        (positions[3 * c +
        axis]! -
        positions[3 * a +
        axis]!) * two;
    return [at(0), at(1), at(2)];
  };
  const [first, second] = [
    column(inverse[0], inverse[2]),
    column(inverse[1], inverse[3]),
  ];
  const xx: number = first[0] ** 2 + first[1] ** 2 + first[2] ** 2;
  const yy: number = second[0] ** 2 + second[1] ** 2 + second[2] ** 2;
  const xy: number = first[0] * second[0] +
    first[1] * second[1] +
    first[2] * second[2];
  const [mean, half] = [
    (xx + yy) / 2,
    Math.sqrt(((xx - yy) / 2) ** 2 + xy ** 2),
  ];
  const turn: number = AutoMovieGeometryMath.atan2(2 * xy, xx - yy) / 2;
  return {
    most: Math.sqrt(mean + half),
    least: Math.sqrt(Math.max(0, mean - half)),
    along: [AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)],
    first,
    second,
  };
}
