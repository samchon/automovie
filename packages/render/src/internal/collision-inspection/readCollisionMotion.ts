import { AutoMovieGeometryPhysics, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { ICollisionMotionPose } from "./ICollisionMotionPose";
import type { IFeaturesResult } from "./IFeaturesResult";
import { features } from "./features";

/**
 * Read the feature points, world box and thickness of one collision part at one
 * placed instant, for comparing its motion between instants.
 *
 * A shape's features are its defining points: a sphere's centre, a capsule's
 * axis ends, a box's corners or a hull's points, placed by the collider pose
 * and the shape transform. An envelope's features are its eight corners.
 * Thickness is the part's smallest full extent.
 *
 * @param part A collected part.
 * @returns Its pose, or null when the part has no geometry.
 */
export function readCollisionMotion(
  part: IAutoMovieSceneCollision.IPart,
): ICollisionMotionPose | null {
  const geometry: IAutoMovieSceneCollision.IPart["geometry"] = part.geometry;
  if (geometry === null) return null;
  if (geometry.kind === "envelope") {
    const { min, max } = geometry.bounds;
    return {
      points: AutoMovieGeometryVector3.boxCorners(min, max),
      box: geometry.bounds,
      thickness: Math.min(max.x - min.x, max.y - min.y, max.z - min.z),
    };
  }
  const { pose, shape } = geometry.collider;
  const q1x: number = pose.rotation.x;
  const q1y: number = pose.rotation.y;
  const q1z: number = pose.rotation.z;
  const q1w: number = pose.rotation.w;
  const a2x: number = q1x + q1x;
  const a2y: number = q1y + q1y;
  const a2z: number = q1z + q1z;
  const axx: number = q1x * a2x;
  const axy: number = q1x * a2y;
  const axz: number = q1x * a2z;
  const ayy: number = q1y * a2y;
  const ayz: number = q1y * a2z;
  const azz: number = q1z * a2z;
  const awx: number = q1w * a2x;
  const awy: number = q1w * a2y;
  const awz: number = q1w * a2z;
  const a00: number = 1 - (ayy + azz);
  const a01: number = axy - awz;
  const a02: number = axz + awy;
  const a10: number = axy + awz;
  const a11: number = 1 - (axx + azz);
  const a12: number = ayz - awx;
  const a20: number = axz - awy;
  const a21: number = ayz + awx;
  const a22: number = 1 - (axx + ayy);

  const q2x: number = shape.transform.rotation.x;
  const q2y: number = shape.transform.rotation.y;
  const q2z: number = shape.transform.rotation.z;
  const q2w: number = shape.transform.rotation.w;
  const b2x: number = q2x + q2x;
  const b2y: number = q2y + q2y;
  const b2z: number = q2z + q2z;
  const bxx: number = q2x * b2x;
  const bxy: number = q2x * b2y;
  const bxz: number = q2x * b2z;
  const byy: number = q2y * b2y;
  const byz: number = q2y * b2z;
  const bzz: number = q2z * b2z;
  const bwx: number = q2w * b2x;
  const bwy: number = q2w * b2y;
  const bwz: number = q2w * b2z;
  const b00: number = 1 - (byy + bzz);
  const b01: number = bxy - bwz;
  const b02: number = bxz + bwy;
  const b10: number = bxy + bwz;
  const b11: number = 1 - (bxx + bzz);
  const b12: number = byz - bwx;
  const b20: number = bxz - bwy;
  const b21: number = byz + bwx;
  const b22: number = 1 - (bxx + byy);

  const r00: number = a00 * b00 + a01 * b10 + a02 * b20;
  const r01: number = a00 * b01 + a01 * b11 + a02 * b21;
  const r02: number = a00 * b02 + a01 * b12 + a02 * b22;
  const r10: number = a10 * b00 + a11 * b10 + a12 * b20;
  const r11: number = a10 * b01 + a11 * b11 + a12 * b21;
  const r12: number = a10 * b02 + a11 * b12 + a12 * b22;
  const r20: number = a20 * b00 + a21 * b10 + a22 * b20;
  const r21: number = a20 * b01 + a21 * b11 + a22 * b21;
  const r22: number = a20 * b02 + a21 * b12 + a22 * b22;

  const p2x: number = shape.transform.position.x;
  const p2y: number = shape.transform.position.y;
  const p2z: number = shape.transform.position.z;
  const tx: number = a00 * p2x + a01 * p2y + a02 * p2z + pose.position.x;
  const ty: number = a10 * p2x + a11 * p2y + a12 * p2z + pose.position.y;
  const tz: number = a20 * p2x + a21 * p2y + a22 * p2z + pose.position.z;

  const local: IFeaturesResult = features(shape);
  const srcPoints = local.points;
  const points: { x: number; y: number; z: number }[] = new Array<{
    x: number;
    y: number;
    z: number;
  }>(srcPoints.length);
  for (let i: number = 0; i < srcPoints.length; ++i) {
    const pt = srcPoints[i]!;
    const px: number = pt.x;
    const py: number = pt.y;
    const pz: number = pt.z;
    points[i] = {
      x: r00 * px + r01 * py + r02 * pz + tx,
      y: r10 * px + r11 * py + r12 * pz + ty,
      z: r20 * px + r21 * py + r22 * pz + tz,
    };
  }
  return {
    points,
    box: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(pose),
    thickness: local.thickness,
  };
}
