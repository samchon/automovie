import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import { isAffineMatrix } from "./isAffineMatrix";

/**
 * Enclose an affinely placed local box by its eight transformed corners.
 *
 * Uses the column-wise min/max affine AABB transform from JoltPhysics
 * `AABox::Transformed` (`7f019b7`, `Jolt/Geometry/AABox.h:193-213`, MIT) and
 * Bullet3 `btTransformAabb` (`d3afe761`, `LinearMath/btAabbUtil2.h:182-196`,
 * zlib; Arvo 1990, Graphics Gems I). Falls back to Three.js's 8-corner
 * projection when the matrix has a non-affine projective row.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the box of a
 * transformed box
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the box of a
 * transformed box
 * @param local A box in the matrix's source space.
 * @param matrix The placement.
 * @returns The world box.
 */
export function readCollisionWorldBox(
  local: THREE.Box3,
  matrix: THREE.Matrix4,
): IAutoMovieSubjectBox {
  if (local.isEmpty())
    return {
      min: { x: Infinity, y: Infinity, z: Infinity },
      max: { x: -Infinity, y: -Infinity, z: -Infinity },
    };
  if (!isAffineMatrix(matrix)) {
    const box: THREE.Box3 = local.clone().applyMatrix4(matrix);
    return {
      min: { x: box.min.x, y: box.min.y, z: box.min.z },
      max: { x: box.max.x, y: box.max.y, z: box.max.z },
    };
  }
  const e: readonly number[] = matrix.elements;
  const lx0: number = local.min.x;
  const ly0: number = local.min.y;
  const lz0: number = local.min.z;
  const lx1: number = local.max.x;
  const ly1: number = local.max.y;
  const lz1: number = local.max.z;

  const ax0: number = e[0]! * lx0;
  const ax1: number = e[0]! * lx1;
  const bx0: number = e[4]! * ly0;
  const bx1: number = e[4]! * ly1;
  const cx0: number = e[8]! * lz0;
  const cx1: number = e[8]! * lz1;

  const ay0: number = e[1]! * lx0;
  const ay1: number = e[1]! * lx1;
  const by0: number = e[5]! * ly0;
  const by1: number = e[5]! * ly1;
  const cy0: number = e[9]! * lz0;
  const cy1: number = e[9]! * lz1;

  const az0: number = e[2]! * lx0;
  const az1: number = e[2]! * lx1;
  const bz0: number = e[6]! * ly0;
  const bz1: number = e[6]! * ly1;
  const cz0: number = e[10]! * lz0;
  const cz1: number = e[10]! * lz1;

  return {
    min: {
      x: e[12]! + (ax0 < ax1 ? ax0 : ax1) + (bx0 < bx1 ? bx0 : bx1) + (cx0 < cx1 ? cx0 : cx1),
      y: e[13]! + (ay0 < ay1 ? ay0 : ay1) + (by0 < by1 ? by0 : by1) + (cy0 < cy1 ? cy0 : cy1),
      z: e[14]! + (az0 < az1 ? az0 : az1) + (bz0 < bz1 ? bz0 : bz1) + (cz0 < cz1 ? cz0 : cz1),
    },
    max: {
      x: e[12]! + (ax0 > ax1 ? ax0 : ax1) + (bx0 > bx1 ? bx0 : bx1) + (cx0 > cx1 ? cx0 : cx1),
      y: e[13]! + (ay0 > ay1 ? ay0 : ay1) + (by0 > by1 ? by0 : by1) + (cy0 > cy1 ? cy0 : cy1),
      z: e[14]! + (az0 > az1 ? az0 : az1) + (bz0 > bz1 ? bz0 : bz1) + (cz0 > cz1 ? cz0 : cz1),
    },
  };
}
