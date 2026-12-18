import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import { readExportDelivery } from "./readExportDelivery";

/** Read the followed cape's vertices in world metres after independent loading. */
export async function readExportFollowedGarment(
  uri: string,
  rewrite: boolean,
): Promise<number[]> {
  const asset: GLTF = await readExportDelivery(uri, rewrite);
  const meshes: THREE.Mesh[] = [];
  asset.scene.traverse((node: THREE.Object3D): void => {
    if (node instanceof THREE.Mesh) meshes.push(node);
  });
  if (asset.animations.length || meshes.length !== 1)
    throw new Error("Expected one static followed layer");
  asset.scene.updateMatrixWorld(true);
  const mesh: THREE.Mesh = meshes[0]!;
  const vertex: THREE.Vector3 = new THREE.Vector3();
  const vertices: number[] = [];
  for (let i: number = 0; i < mesh.geometry.getAttribute("position").count; ++i) {
    mesh.getVertexPosition(i, vertex).applyMatrix4(mesh.matrixWorld);
    vertices.push(vertex.x, vertex.y, vertex.z);
  }
  return vertices;
}
