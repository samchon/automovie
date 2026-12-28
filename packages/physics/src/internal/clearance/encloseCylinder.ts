import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolidCylinder,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Lay a prism around a cylinder. Its sides touch the round one along their middle
 * lines, so nothing of the cylinder stands out, and its edges stand out by
 * `radius * (1 / cos(pi / sides) - 1)`.
 *
 * @param sides How many flat sides it has, 3 at least.
 */
export function encloseCylinder(
  { transform, radius, halfLength }: IAutoMovieRigSolidCylinder,
  sides: number,
): Separation.ISeparationCore {
  const cosine: number = AutoMovieGeometryMath.adjacentFloat64(
    AutoMovieGeometryMath.cos(Math.PI / sides),
    false,
  );
  const outer: number =
    radius === 0
      ? 0
      : AutoMovieGeometryMath.adjacentFloat64(radius / cosine, true);
  const corners: IAutoMovieVector3[] = [];
  const normals: IAutoMovieVector3[] = [];
  const loops: number[][] = [];
  for (let side: number = 0; side < sides; ++side) {
    const edge: number = (2 * Math.PI * side) / sides;
    const middle: number = (2 * Math.PI * (side + 0.5)) / sides;
    const x: number = outer * AutoMovieGeometryMath.cos(edge);
    const z: number = outer * AutoMovieGeometryMath.sin(edge);
    corners.push({ x, y: -halfLength, z }, { x, y: halfLength, z });
    normals.push({
      x: AutoMovieGeometryMath.cos(middle),
      y: 0,
      z: AutoMovieGeometryMath.sin(middle),
    });
    const next: number = (side + 1) % sides;
    loops.push([2 * side, 2 * side + 1, 2 * next + 1, 2 * next]);
  }
  const around: number[] = Array.from({ length: sides }, (_, side) => 2 * side);
  loops.push(around, around.map((corner) => corner + 1).reverse());
  normals.push({ x: 0, y: -1, z: 0 }, { x: 0, y: 1, z: 0 });
  return Separation.assembleSeparationCore(
    transform,
    corners,
    loops,
    normals,
    0,
  );
}
