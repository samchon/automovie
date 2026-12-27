import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { AutoMovieRecoveryRefusalCode } from "../contracts";

import type { IRecoveryChartFaceMeasurement } from "./IRecoveryChartFaceMeasurement";

/**
 * Admit the indexed triangle before measuring the registered millimetre face.
 * A collapsed face has no positive area.
 */
export function measureRecoveryChartFace(
  vertices: readonly Readonly<AutoMovieVector3Tuple>[],
  triangle: readonly [number, number, number],
  fail: (reason: string, code: AutoMovieRecoveryRefusalCode) => never,
): IRecoveryChartFaceMeasurement {
  if (new Set(triangle).size !== 3)
    fail("triangle addresses are invalid", "invalid-input");
  for (const id of triangle)
    if (id < 0 || id >= vertices.length)
      fail("triangle addresses are invalid", "invalid-input");
  const a: Readonly<AutoMovieVector3Tuple> = vertices[triangle[0]]!,
    b: Readonly<AutoMovieVector3Tuple> = vertices[triangle[1]]!,
    c: Readonly<AutoMovieVector3Tuple> = vertices[triangle[2]]!;
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    AutoMovieGeometrySolidVector.sub(b, a),
    AutoMovieGeometrySolidVector.sub(c, a),
  );
  const length: number = AutoMovieGeometrySolidVector.norm(normal);
  const areaMm2: number = length / 2;
  if (areaMm2 <= 0) fail("a triangle area is collapsed", "collapsed");
  return { normal, length, areaMm2 };
}
