import * as THREE from "three";

import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { ICameraThreeRuntime } from "./ICameraThreeRuntime";
import { STOCK_CAMERA_THREE } from "./STOCK_CAMERA_THREE";
import { hasStockCameraAttribute } from "./hasStockCameraAttribute";

/** Keep overridden geometry and skin queries on the live surface path. */
export function hasStockCameraBounds(
  mesh: THREE.Mesh,
  runtimes: readonly ICameraThreeRuntime[] = STOCK_CAMERA_THREE,
): boolean {
  const skin: PosedSkinnedMesh | undefined =
    isAutoMovieSkinnedMesh(mesh) ? mesh : undefined;
  const meshPrototype: THREE.Mesh = Object.getPrototypeOf(mesh);
  const stockMesh: boolean = skin === undefined
    ? runtimes.some(
        ({ Mesh }: ICameraThreeRuntime): boolean => meshPrototype === Mesh.prototype,
      )
    : meshPrototype === PosedSkinnedMesh.prototype;
  if (
    !stockMesh ||
    mesh.getVertexPosition !== meshPrototype.getVertexPosition ||
    Object.getOwnPropertyDescriptor(mesh, "geometry")?.get !== undefined ||
    Object.getOwnPropertyDescriptor(mesh, "matrixWorld")?.get !== undefined ||
    !runtimes.some(({ BufferGeometry }: ICameraThreeRuntime): boolean =>
      mesh.geometry.getAttribute === BufferGeometry.prototype.getAttribute &&
      mesh.geometry.computeBoundingBox === BufferGeometry.prototype.computeBoundingBox,
    )
  )
    return false;
  const { position, skinIndex, skinWeight, skinIndex1, skinWeight1 } =
    mesh.geometry.attributes;
  return skin === undefined
    ? hasStockCameraAttribute(position, runtimes)
    : skin.computeBoundingBox ===
        PosedSkinnedMesh.prototype.computeBoundingBox &&
        skin.tolerance === PosedSkinnedMesh.prototype.tolerance &&
        !hasGeometryMorphTargets(skin.geometry) &&
        [
          position,
          skinIndex,
          skinWeight,
          ...(skinIndex1 !== undefined ? [skinIndex1] : []),
          ...(skinWeight1 !== undefined ? [skinWeight1] : []),
        ].every((attribute: typeof position): boolean =>
          hasStockCameraAttribute(attribute, runtimes),
        );
}
