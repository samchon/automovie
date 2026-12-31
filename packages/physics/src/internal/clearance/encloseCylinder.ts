import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigSolidCylinder,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRoundForm } from "./IRoundForm";
import { cylinderPad } from "./cylinderPad";
import { cylinderSpread } from "./cylinderSpread";
import { readRoundForm } from "./readRoundForm";

/**
 * Lay a prism around a cylinder. The middle lines of its sides lie outside the round one
 * by more than rounding can move them, so nothing of the cylinder stands out. Its edges
 * stand out by no more than {@link cylinderSpread}.
 *
 * @param sides How many flat sides it has, 4 at least.
 * @param forms Angles and faces that the prisms of one preparation share.
 */
export function encloseCylinder(
  { transform, radius, halfLength }: IAutoMovieRigSolidCylinder,
  sides: number,
  forms: Map<number, IRoundForm> = new Map(),
): AutoMovieGeometrySeparationOperations.ISeparationCore {
  // The spread holds three allowances. Two widen the prism, so that its flat sides stay
  // outside after rounding, and the last one is left for its corners.
  const outer: number =
    radius === 0
      ? 0
      : radius + (cylinderSpread(radius, sides) - cylinderPad(radius));
  const { edges, normals, loops } = readRoundForm(sides, forms);
  const corners: IAutoMovieVector3[] = [];
  for (let side: number = 0; side < sides; ++side) {
    const x: number = outer * edges[2 * side]!;
    const z: number = outer * edges[2 * side + 1]!;
    corners.push({ x, y: -halfLength, z }, { x, y: halfLength, z });
  }
  return AutoMovieGeometrySeparationOperations.assembleSeparationCore(
    transform,
    corners,
    loops,
    normals,
    0,
  );
}
