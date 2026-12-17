import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Seek a relocated prop and measure the imported handle centres in world coordinates. */
export async function readExportProp(
  source: string | ArrayBuffer,
  keys: number[],
  probes: number[],
  pointers: string[],
): Promise<number[][]> {
  const loader = new GLTFLoader();
  const { parser, scene, animations } = await (typeof source === "string"
    ? loader.loadAsync(source)
    : loader.parseAsync(source, ""));
  const mixer = new THREE.AnimationMixer(scene);
  const meshes = scene.getObjectsByProperty("isMesh", true) as THREE.Mesh[];
  try {
    if (
      scene.children.length !== 1 ||
      animations.length !== 1 ||
      animations[0]!.tracks.length !== 2
    )
      throw new Error("Expected one prop with translation and rotation.");
    for (const track of animations[0]!.tracks)
      for (const t of keys)
        if (!track.times.includes(Math.fround(t)))
          throw new Error("Missing event at " + t);
    const action = mixer.clipAction(animations[0]!).setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    const handles = pointers.map((pointer) => {
      const mesh = meshes.find(
        (part) => "/nodes/" + parser.associations.get(part)?.nodes === pointer,
      );
      if (!mesh) throw new Error("Missing handle " + pointer);
      mesh.geometry.computeBoundingBox();
      return {
        mesh,
        center: mesh.geometry.boundingBox!.getCenter(new THREE.Vector3()),
      };
    });
    return probes.map((t) => {
      action.reset().play();
      mixer.setTime(t);
      scene.updateMatrixWorld(true);
      const turn = scene.children[0]!.getWorldQuaternion(new THREE.Quaternion());
      return [...turn.toArray(), ...handles.flatMap(({ mesh, center }) =>
        center.clone().applyMatrix4(mesh.matrixWorld).toArray())];
    });
  } finally {
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      for (const material of [mesh.material].flat()) material.dispose();
    }
  }
}
