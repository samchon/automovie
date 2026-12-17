import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import { readExportDelivery } from "./readExportDelivery";

/** Read the imported default and seek the edited vertex through a single action. */
export async function readExportExpression(
  uri: string,
  times: number[],
  rewrite: boolean,
): Promise<number[][]> {
  const gltf: GLTF = await readExportDelivery(uri, rewrite);
  const mesh: THREE.Object3D | undefined = gltf.scene.getObjectByProperty(
    "isSkinnedMesh",
    true,
  );
  if (!(mesh instanceof THREE.SkinnedMesh) || gltf.animations.length !== 1)
    throw new Error("Expected one editable animated rig.");
  const point: THREE.Vector3 = new THREE.Vector3();
  gltf.scene.updateMatrixWorld(true);
  const samples: number[][] = [
    mesh.getVertexPosition(1, point).applyMatrix4(mesh.matrixWorld).toArray(),
  ];
  const mixer: THREE.AnimationMixer = new THREE.AnimationMixer(gltf.scene);
  const action: THREE.AnimationAction = mixer.clipAction(gltf.animations[0]!);
  action.clampWhenFinished = true;
  action.setLoop(THREE.LoopOnce, 1).play();
  for (const time of times) {
    mixer.setTime(time);
    gltf.scene.updateMatrixWorld(true);
    samples.push(
      mesh.getVertexPosition(1, point).applyMatrix4(mesh.matrixWorld).toArray(),
    );
  }
  return samples;
}
