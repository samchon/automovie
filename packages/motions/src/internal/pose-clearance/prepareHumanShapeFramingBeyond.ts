import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanShapeFramingFramed } from "./IHumanShapeFramingFramed";

/**
 * Whether a point surely lies farther outside a shape than `bound`, by a
 * measure never more than its signed distance: its distance from the shape's
 * bounding sphere, then for a hull the greatest of its face planes'
 * distances, which is the distance itself inside and no more than it outside.
 * The scan stops at the first face beyond, so the answer is the greatest's
 * without reading every face.
 */
export function prepareHumanShapeFramingBeyond(
  shape: IHumanShapeFramingFramed,
): (p: IAutoMovieVector3, bound: number) => boolean {
  const { centre, radius, faces, hullFaces } = shape;
  const cx0: number = centre.x;
  const cy0: number = centre.y;
  const cz0: number = centre.z;
  function outside(p: IAutoMovieVector3, bound: number): boolean {
    const cx: number = p.x - cx0;
    const cy: number = p.y - cy0;
    const cz: number = p.z - cz0;
    const limit: number = radius + bound;
    if (limit < 0) return true;
    const sq: number = cx * cx + cy * cy + cz * cz;
    return sq > limit * limit && Math.sqrt(sq) - radius > bound;
  }
  if (faces === undefined && hullFaces === undefined) return outside;
  const q: IAutoMovieQuaternion = shape.inverse!;
  const origin: IAutoMovieVector3 = shape.origin!;
  const ox: number = origin.x;
  const oy: number = origin.y;
  const oz: number = origin.z;
  // Precompute 3x3 rotation matrix for `shape.inverse` once per framed shape.
  const qx: number = q.x;
  const qy: number = q.y;
  const qz: number = q.z;
  const qw: number = q.w;
  const xx: number = qx * qx;
  const yy: number = qy * qy;
  const zz: number = qz * qz;
  const xy: number = qx * qy;
  const xz: number = qx * qz;
  const yz: number = qy * qz;
  const wx: number = qw * qx;
  const wy: number = qw * qy;
  const wz: number = qw * qz;
  const m00: number = 1 - 2 * (yy + zz);
  const m01: number = 2 * (xy - wz);
  const m02: number = 2 * (xz + wy);
  const m10: number = 2 * (xy + wz);
  const m11: number = 1 - 2 * (xx + zz);
  const m12: number = 2 * (yz - wx);
  const m20: number = 2 * (xz - wy);
  const m21: number = 2 * (yz + wx);
  const m22: number = 1 - 2 * (xx + yy);
  if (faces !== undefined) {
    const faceCount: number = faces.length;
    return (p: IAutoMovieVector3, bound: number): boolean => {
      const cx: number = p.x - cx0;
      const cy: number = p.y - cy0;
      const cz: number = p.z - cz0;
      const limit: number = radius + bound;
      if (limit < 0) return true;
      const sq: number = cx * cx + cy * cy + cz * cz;
      if (sq > limit * limit && Math.sqrt(sq) - radius > bound) return true;
      const vx: number = p.x - ox;
      const vy: number = p.y - oy;
      const vz: number = p.z - oz;
      const x: number = m00 * vx + m01 * vy + m02 * vz;
      const y: number = m10 * vx + m11 * vy + m12 * vz;
      const z: number = m20 * vx + m21 * vy + m22 * vz;
      for (let f: number = 0; f < faceCount; f += 4)
        if (
          faces[f]! * x + faces[f +
            1]! * y + faces[f +
            2]! * z - faces[f +
            3]! >
          bound
        )
          return true;
      return false;
    };
  }
  const faceList = hullFaces!;
  const count: number = faceList.length;
  return (p: IAutoMovieVector3, bound: number): boolean => {
    const cx: number = p.x - cx0;
    const cy: number = p.y - cy0;
    const cz: number = p.z - cz0;
    const limit: number = radius + bound;
    if (limit < 0) return true;
    const sq: number = cx * cx + cy * cy + cz * cz;
    if (sq > limit * limit && Math.sqrt(sq) - radius > bound) return true;
    const vx: number = p.x - ox;
    const vy: number = p.y - oy;
    const vz: number = p.z - oz;
    const x: number = m00 * vx + m01 * vy + m02 * vz;
    const y: number = m10 * vx + m11 * vy + m12 * vz;
    const z: number = m20 * vx + m21 * vy + m22 * vz;
    for (let f: number = 0; f < count; ++f) {
      const face = faceList[f]!;
      const n: IAutoMovieVector3 = face.normal;
      if (n.x * x + n.y * y + n.z * z - face.offset > bound) return true;
    }
    return false;
  };
}
