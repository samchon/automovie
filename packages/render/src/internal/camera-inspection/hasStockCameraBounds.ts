import * as THREE from "three";

import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { hasStockCameraAttribute } from "./hasStockCameraAttribute";

/** Keep overridden geometry and skin queries on the live surface path. */
export function hasStockCameraBounds(mesh: THREE.Mesh): boolean {
  const skin: PosedSkinnedMesh | undefined =
    isAutoMovieSkinnedMesh(mesh) ? mesh : undefined;
  const meshPrototype: THREE.Mesh =
    skin === undefined ? THREE.Mesh.prototype : PosedSkinnedMesh.prototype;
  if (
    Object.getPrototypeOf(mesh) !== meshPrototype ||
    mesh.getVertexPosition !== meshPrototype.getVertexPosition ||
    Object.getOwnPropertyDescriptor(mesh, "geometry")?.get !== undefined ||
    Object.getOwnPropertyDescriptor(mesh, "matrixWorld")?.get !== undefined ||
    mesh.geometry.getAttribute !== THREE.BufferGeometry.prototype.getAttribute ||
    mesh.geometry.computeBoundingBox !==
      THREE.BufferGeometry.prototype.computeBoundingBox
  )
    return false;
  const { position, skinIndex, skinWeight, skinIndex1, skinWeight1 } =
    mesh.geometry.attributes;
  return skin === undefined
    ? hasStockCameraAttribute(position)
    : skin.computeBoundingBox ===
        PosedSkinnedMesh.prototype.computeBoundingBox &&
        skin.tolerance === PosedSkinnedMesh.prototype.tolerance &&
        !skin.geometry.morphAttributes.position?.length &&
        [
          position,
          skinIndex,
          skinWeight,
          ...(skinIndex1 !== undefined ? [skinIndex1] : []),
          ...(skinWeight1 !== undefined ? [skinWeight1] : []),
        ].every(hasStockCameraAttribute);
}
