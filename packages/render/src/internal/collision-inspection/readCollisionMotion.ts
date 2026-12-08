import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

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
const MOTION_POSE_CACHE: WeakMap<
  IAutoMovieSceneCollision.IPart,
  ICollisionMotionPose | null
> = new WeakMap();

export function readCollisionMotion(
  part: IAutoMovieSceneCollision.IPart,
): ICollisionMotionPose | null {
  const cached: ICollisionMotionPose | null | undefined =
    MOTION_POSE_CACHE.get(part);
  if (cached !== undefined) return cached;
  const pose: ICollisionMotionPose | null = computeCollisionMotion(part);
  MOTION_POSE_CACHE.set(part, pose);
  return pose;
}

function computeCollisionMotion(
  part: IAutoMovieSceneCollision.IPart,
): ICollisionMotionPose | null {
  const geometry: IAutoMovieSceneCollision.IPart["geometry"] = part.geometry;
  if (geometry === null) return null;
  if (geometry.kind === "envelope") {
    const { min, max } = geometry.bounds;
    return {
      points: AutoMovieEngineVector3.boxCorners(min, max),
      box: geometry.bounds,
      thickness: Math.min(max.x - min.x, max.y - min.y, max.z - min.z),
    };
  }
  const { pose, shape } = geometry.collider;
  const place: THREE.Matrix4 = new THREE.Matrix4()
    .compose(
      new THREE.Vector3(pose.position.x, pose.position.y, pose.position.z),
      new THREE.Quaternion(
        pose.rotation.x,
        pose.rotation.y,
        pose.rotation.z,
        pose.rotation.w,
      ),
      new THREE.Vector3(1, 1, 1),
    )
    .multiply(
      new THREE.Matrix4().compose(
        new THREE.Vector3(
          shape.transform.position.x,
          shape.transform.position.y,
          shape.transform.position.z,
        ),
        new THREE.Quaternion(
          shape.transform.rotation.x,
          shape.transform.rotation.y,
          shape.transform.rotation.z,
          shape.transform.rotation.w,
        ),
        new THREE.Vector3(1, 1, 1),
      ),
    );
  const local: IFeaturesResult = features(shape);
  return {
    points: local.points.map(
      (point: THREE.Vector3): { x: number; y: number; z: number } => {
        const world: THREE.Vector3 = point.applyMatrix4(place);
        return { x: world.x, y: world.y, z: world.z };
      },
    ),
    box: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose),
    thickness: local.thickness,
  };
}
