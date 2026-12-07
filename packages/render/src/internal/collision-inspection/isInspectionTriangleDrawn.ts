import * as THREE from "three";

import type { IInspectionSurface } from "./IInspectionSurface";

/**
 * Whether a triangle the ray along `direction` hits is drawn from that side.
 *
 * Three culls by the side a triangle shows: a `FrontSide` material draws a
 * triangle whose corners wind counter-clockwise on screen, a `BackSide` one
 * the others, and a `DoubleSide` one both. A world matrix that mirrors swaps
 * the two, as three swaps its front face for it. The screen winding is the
 * sign of the world normal against the ray, for perspective and orthographic
 * cameras alike.
 */
export function isInspectionTriangleDrawn(
  surface: IInspectionSurface,
  triangle: number,
  direction: readonly number[],
): boolean {
  const side: THREE.Side = surface.materials[triangle]!.side;
  if (side === THREE.DoubleSide) return true;
  const p: readonly number[] = surface.positions;
  const at: number = triangle * 9;
  const ux: number = p[at + 3]! - p[at]!;
  const uy: number = p[at + 4]! - p[at + 1]!;
  const uz: number = p[at + 5]! - p[at + 2]!;
  const vx: number = p[at + 6]! - p[at]!;
  const vy: number = p[at + 7]! - p[at + 1]!;
  const vz: number = p[at + 8]! - p[at + 2]!;
  const facing: number =
    (uy * vz - uz * vy) * direction[0]! +
    (uz * vx - ux * vz) * direction[1]! +
    (ux * vy - uy * vx) * direction[2]!;
  const front: boolean = facing < 0 !== surface.mirrored;
  return side === THREE.FrontSide ? front : !front;
}
