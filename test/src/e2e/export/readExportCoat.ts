import * as THREE from "three";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Read every deformed coat vertex from the external player in world space. */
export async function readExportCoat(uri: string, probes?: number[]): Promise<number[]> {
  const gltf: GLTF = await new GLTFLoader().loadAsync(uri);
  if (gltf.animations.length !== (probes ? 1 : 0)) throw new Error("Unexpected coat animation count.");
  const meshes: THREE.Object3D[] = gltf.scene.getObjectsByProperty("isSkinnedMesh", true);
  const coat: THREE.Object3D | undefined = meshes[0];
  if (meshes.length !== 1 || !(coat instanceof THREE.SkinnedMesh))
    throw new Error("Expected one articulated coat.");
  const vertices: number[] = [];
  const position: THREE.Vector3 = new THREE.Vector3();
  const count: number = coat.geometry.getAttribute("position").count;
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const action = probes && mixer.clipAction(gltf.animations[0]!);
  if (action) {
    action.clampWhenFinished = true;
    action.setLoop(THREE.LoopOnce, 1);
  }
  try {
    for (const t of probes ?? [0]) {
      action?.reset().play();
      mixer.setTime(t);
      gltf.scene.updateMatrixWorld(true);
      for (let i: number = 0; i < count; ++i) {
        coat.getVertexPosition(i, position).applyMatrix4(coat.matrixWorld);
        vertices.push(position.x, position.y, position.z);
      }
    }
    return vertices;
  } finally {
    mixer.stopAllAction();
    mixer.uncacheRoot(gltf.scene);
    coat.skeleton.dispose();
    for (const mesh of gltf.scene.getObjectsByProperty("isMesh", true) as THREE.Mesh[]) {
      mesh.geometry.dispose();
      for (const material of [mesh.material].flat()) material.dispose();
    }
  }
}
