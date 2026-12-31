import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

/**
 * Turn a vector back by what a sway has turned it.
 *
 * @param sway Radians per second.
 * @param seconds How long it has turned.
 */
export function turnBack(
  sway: readonly [number, number, number],
  seconds: number,
  one: ArrayLike<number>,
): readonly [number, number, number] {
  const [a, b, c]: readonly [number, number, number] = sway;
  if (a === 0 && b === 0 && c === 0) return [one[0]!, one[1]!, one[2]!];
  const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: -seconds * a, y: -seconds * b, z: -seconds * c }),
    { x: one[0]!, y: one[1]!, z: one[2]! },
  );
  return [x, y, z];
}
