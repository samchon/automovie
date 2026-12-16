import * as THREE from "three";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Read the complete deformed coat from the external loader in model space. */
export async function readExportCoat(uri: string): Promise<number[]> {
  const gltf: GLTF = await new GLTFLoader().loadAsync(uri);
  gltf.scene.updateMatrixWorld(true);
  const meshes: THREE.Object3D[] = gltf.scene.getObjectsByProperty("isSkinnedMesh", true);
  const coat: THREE.Object3D | undefined = meshes[0];
  if (meshes.length !== 1 || !(coat instanceof THREE.SkinnedMesh))
    throw new Error("Expected one articulated coat.");
  const vertices: number[] = [];
  const position: THREE.Vector3 = new THREE.Vector3();
  const count: number = coat.geometry.getAttribute("position").count;
  for (let i: number = 0; i < count; ++i) {
    coat.getVertexPosition(i, position).applyMatrix4(coat.matrixWorld);
    vertices.push(position.x, position.y, position.z);
  }
  return vertices;
}
