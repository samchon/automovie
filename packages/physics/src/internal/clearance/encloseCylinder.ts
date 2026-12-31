import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolidCylinder,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cylinderPad } from "./cylinderPad";
import { cylinderSpread } from "./cylinderSpread";

/**
 * Lay a prism around a cylinder. The middle lines of its sides lie outside the round one
 * by more than rounding can move them, so nothing of the cylinder stands out. Its edges
 * stand out by no more than {@link cylinderSpread}.
 *
 * @param sides How many flat sides it has, 4 at least.
 */
export function encloseCylinder(
  { transform, radius, halfLength }: IAutoMovieRigSolidCylinder,
  sides: number,
): AutoMovieGeometrySeparationOperations.ISeparationCore {
  // The spread holds three allowances. Two widen the prism, so that its flat sides stay
  // outside after rounding, and the last one is left for its corners.
  const outer: number =
    radius === 0
      ? 0
      : radius + (cylinderSpread(radius, sides) - cylinderPad(radius));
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
  return AutoMovieGeometrySeparationOperations.assembleSeparationCore(
    transform,
    corners,
    loops,
    normals,
    0,
  );
}
