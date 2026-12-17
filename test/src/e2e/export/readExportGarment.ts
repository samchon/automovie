import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import { readExportDelivery } from "./readExportDelivery";

/** Inspect both chart copies of the shared particle after independent loading. */
export async function readExportGarment(
  uri: string,
  rewrite: boolean,
): Promise<number[]> {
  const asset: GLTF = await readExportDelivery(uri, rewrite);
  const meshes: THREE.Mesh[] = [];
  asset.scene.traverse((node: THREE.Object3D): void => {
    if (node instanceof THREE.Mesh) meshes.push(node);
  });
  if (
    asset.animations.length ||
    meshes.length !== 2 ||
    meshes[0]!.material !== meshes[1]!.material
  )
    throw new Error("Expected two static layers sharing one finish");
  asset.scene.updateMatrixWorld(true);
  return meshes.map((mesh: THREE.Mesh): number => {
    const point: THREE.Vector3 = mesh.getVertexPosition(2, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
    const alias: THREE.Vector3 = mesh.getVertexPosition(3, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
    const uv = mesh.geometry.getAttribute("uv");
    const normal = mesh.geometry.getAttribute("normal");
    if (!point.equals(alias) || uv.getX(3) - uv.getX(2) !== 2 ||
        normal.getZ(2) !== 1 || normal.getZ(3) !== 1)
      throw new Error("The seam lost its shared position, normals or distinct UVs");
    return point.z;
  }).sort((a: number, b: number): number => a - b);
}
