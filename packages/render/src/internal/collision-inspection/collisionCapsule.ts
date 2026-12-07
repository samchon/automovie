import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import { COLLISION_IDENTITY } from "./COLLISION_IDENTITY";
import { COLLISION_UP } from "./COLLISION_UP";

/**
 * One enclosing capsule along a nondegenerate world segment.
 */
export function collisionCapsule(
  id: string,
  group: IAutoMovieSceneCollision.IGroup,
  segment: THREE.Line3,
  axis: THREE.Vector3,
  length: number,
  radius: number,
): IAutoMovieSceneCollision.IPart {
  const rotation: THREE.Quaternion = new THREE.Quaternion().setFromUnitVectors(
    COLLISION_UP,
    axis.divideScalar(length),
  );
  const center: THREE.Vector3 = segment.getCenter(new THREE.Vector3());
  return {
    id,
    group,
    geometry: {
      kind: "shape",
      basis: "enclosing",
      collider: {
        body: id,
        bone: "root",
        pose: {
          position: { x: center.x, y: center.y, z: center.z },
          rotation: {
            x: rotation.x,
            y: rotation.y,
            z: rotation.z,
            w: rotation.w,
          },
        },
        shape: {
          id,
          material: "displayed",
          transform: COLLISION_IDENTITY,
          kind: "capsule",
          radius,
          halfLength: length / 2,
        },
      },
    },
  };
}
