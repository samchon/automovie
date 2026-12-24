import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Seek a moving prop and measure its handles in world coordinates.
 *
 * @param tracks Channels that the clip was written with.
 * @returns At each probe four numbers of the turn and three of the middle of each handle.
 */
export async function readExportProp(
  source: string | ArrayBuffer,
  keys: number[],
  probes: number[],
  pointers: readonly (readonly string[])[],
  tracks: number,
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
      animations[0]!.tracks.length !== tracks
    )
      throw new Error("Expected one prop with every channel of its clip.");
    for (const track of animations[0]!.tracks)
      for (const t of keys)
        if (!track.times.includes(Math.fround(t)))
          throw new Error("Missing event at " + t);
    scene.updateMatrixWorld(true);
    const vertex = new THREE.Vector3();
    const action = mixer.clipAction(animations[0]!).setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    const handles = pointers.map((group) => {
      if (group.length === 0) throw new Error("Missing handle group");
      const parts = group.map((pointer) => {
        const mesh = meshes.find(
          (part) => "/nodes/" + parser.associations.get(part)?.nodes === pointer,
        );
        if (!mesh) throw new Error("Missing handle " + pointer);
        return mesh;
      });
      // At rest the parts of a handle are where the model has them, so its middle moves with each of them.
      const box = new THREE.Box3();
      for (const mesh of parts) {
        const positions = mesh.geometry.getAttribute("position");
        if (!positions) throw new Error("Missing handle positions");
        for (let i = 0; i < positions.count; ++i)
          box.expandByPoint(vertex.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld));
      }
      const anchor: THREE.Object3D = parts[0]!;
      return {
        anchor,
        center: box.getCenter(new THREE.Vector3()).applyMatrix4(anchor.matrixWorld.clone().invert()),
      };
    });
    return probes.map((t) => {
      action.reset().play();
      mixer.setTime(t);
      scene.updateMatrixWorld(true);
      return handles.flatMap(({ anchor, center }) => [
        ...anchor.getWorldQuaternion(new THREE.Quaternion()).toArray(),
        ...center.clone().applyMatrix4(anchor.matrixWorld).toArray(),
      ]);
    });
  } finally {
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      if (Array.isArray(mesh.material)) {
        for (const material of mesh.material) material.dispose();
      } else {
        mesh.material.dispose();
      }
    }
  }
}
