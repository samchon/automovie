import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

const crossVector3 = AutoMovieGeometryVector3.cross;
const lengthVector3 = AutoMovieGeometryVector3.length;
const scaleVector3 = AutoMovieGeometryVector3.scale;
const subtractVector3 = AutoMovieGeometryVector3.subtract;

/** A separating direction for coincident closest points. */
export function indexedClothCoincidentNormal(
  a: Vector,
  b: Vector,
  c: Vector,
  d: Vector,
  split: 1 | 2,
  relative: Vector,
): Vector {
  const speed: number = lengthVector3(relative);
  if (speed > 0) return scaleVector3(relative, -1 / speed);
  const direction: Vector =
    split === 1
      ? crossVector3(subtractVector3(c, b), subtractVector3(d, b))
      : crossVector3(subtractVector3(b, a), subtractVector3(d, c));
  const length: number = lengthVector3(direction);
  return length > 0
    ? scaleVector3(direction, 1 / length)
    : { x: 1, y: 0, z: 0 };
}
