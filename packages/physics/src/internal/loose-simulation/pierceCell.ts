import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

const { cross, dot, sub } = AutoMovieGeometrySolidVector;

/**
 * Read where a line goes through the plane of a triangle: the weights of its corners there, and the
 * share of the way between both given places. Along the plane they are no finite numbers.
 *
 * @reference Möller and Trumbore, Fast, minimum storage ray/triangle intersection, Journal of Graphics Tools 2(1), 1997.
 */
export function pierceCell(
  places: Float64Array,
  corners: readonly number[],
  [from, to]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple],
): { readonly weights: readonly [number, number, number]; readonly share: number } {
  const [a, b, c]: readonly AutoMovieVector3Tuple[] = corners.map(
    (corner): AutoMovieVector3Tuple => [
      places[3 * corner],
      places[3 * corner + 1],
      places[3 * corner + 2],
    ],
  );
  const [way, u, v, off]: readonly AutoMovieVector3Tuple[] = [
    sub(to, from),
    sub(b, a),
    sub(c, a),
    sub(from, a),
  ];
  const [across, other]: readonly AutoMovieVector3Tuple[] = [cross(way, v), cross(off, u)];
  const whole: number = dot(u, across);
  const [second, third]: [number, number] = [
    dot(off, across) / whole,
    dot(way, other) / whole,
  ];
  return {
    weights: [1 - second - third, second, third],
    share: dot(v, other) / whole,
  };
}
