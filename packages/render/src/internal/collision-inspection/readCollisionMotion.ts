import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { ICollisionMotionPose } from "./ICollisionMotionPose";
import { features } from "./features";

/**
 * Read the feature points and world box of one collision part at one
 * placed instant, for comparing its motion between instants.
 *
 * A shape's features are its defining points: a sphere's centre, a capsule's
 * axis ends, a box's corners or a hull's points, placed by the collider pose
 * and the shape transform. An envelope's features are its eight corners.
 *
 * @param part A collected part.
 * @param placedBox The outward box of the part's shape at its pose, when the
 *   caller has it. It is prepared here otherwise.
 * @returns Its pose, or null when the part has no geometry.
 */
export function readCollisionMotion(
  part: IAutoMovieSceneCollision.IPart,
  placedBox?: IAutoMovieSubjectBox,
): ICollisionMotionPose | null {
  const geometry: IAutoMovieSceneCollision.IPart["geometry"] = part.geometry;
  if (geometry === null) return null;
  if (geometry.kind === "envelope") {
    const { min, max } = geometry.bounds;
    return {
      points: AutoMovieGeometryVector3.boxCorners(min, max),
      box: geometry.bounds,
    };
  }
  const { pose, shape } = geometry.collider;
  const place: THREE.Matrix4 = matrixOf(pose).multiply(
    matrixOf(shape.transform),
  );
  return {
    points: features(shape).map((point: THREE.Vector3): IAutoMovieVector3 => {
      const { x, y, z }: THREE.Vector3 = point.applyMatrix4(place);
      return { x, y, z };
    }),
    box: placedBox ??
      AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape, true)(pose),
  };
}

function matrixOf(place: {
  readonly position: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
}): THREE.Matrix4 {
  const { x, y, z, w }: IAutoMovieQuaternion = place.rotation;
  return new THREE.Matrix4()
    .makeRotationFromQuaternion(new THREE.Quaternion(x, y, z, w))
    .setPosition(place.position.x, place.position.y, place.position.z);
}
