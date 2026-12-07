import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";
import * as THREE from "three";

import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import { IDENTITY_COLLIDER_POSE } from "./IDENTITY_COLLIDER_POSE";
import { INSPECTION_BOX_AXES } from "./INSPECTION_BOX_AXES";
import { finiteAffine } from "./finiteAffine";

/**
 * Represent the actual affine box corners even under a sheared parent.
 */
export function placeDisplayedBox(
  id: string,
  box: THREE.Box3,
  matrix: THREE.Matrix4,
): IAutoMoviePreparePhysicalGeometry.ICollider | null {
  const e: readonly number[] = matrix.elements;
  if (!finiteAffine(matrix)) return null;
  const center: THREE.Vector3 = box
    .getCenter(new THREE.Vector3())
    .applyMatrix4(matrix);
  const shapeBase = {
    id,
    material: "displayed",
    transform: IDENTITY_COLLIDER_POSE,
  };
  let shape: IAutoMoviePhysicalShape;
  if ([e[1], e[2], e[4], e[6], e[8], e[9]].every((x) => x === 0)) {
    const halfExtents: THREE.Vector3 = box
      .getSize(new THREE.Vector3())
      .multiplyScalar(0.5);
    halfExtents.multiply(
      new THREE.Vector3(Math.abs(e[0]!), Math.abs(e[5]!), Math.abs(e[10]!)),
    );
    if (
      INSPECTION_BOX_AXES.some(
        (key) => Math.fround(halfExtents[key]) <= 0,
      )
    )
      return null;
    shape = { ...shapeBase, kind: "box", halfExtents };
  } else {
    const points: THREE.Vector3[] = [];
    for (const x of [box.min.x, box.max.x])
      for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z])
          points.push(
            new THREE.Vector3(x, y, z).applyMatrix4(matrix).sub(center),
          );
    shape = { ...shapeBase, kind: "hull", points };
  }
  return {
    body: id,
    bone: "root",
    pose: { ...IDENTITY_COLLIDER_POSE, position: center },
    shape,
  };
}
