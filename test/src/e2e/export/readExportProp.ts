import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Seek a relocated prop and measure the imported handle centres in world coordinates. */
export async function readExportProp(
  source: string | ArrayBuffer,
  keys: number[],
  probes: number[],
  pointers: readonly (readonly string[])[],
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
    const root = scene.children[0]!;
    scene.updateMatrixWorld(true);
    const rootInverse = root.matrixWorld.clone().invert();
    const localMatrix = new THREE.Matrix4();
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
      if (parts.length === 1) {
        const mesh = parts[0]!;
        mesh.geometry.computeBoundingBox();
        return {
          anchor: mesh as THREE.Object3D,
          center: mesh.geometry.boundingBox!.getCenter(new THREE.Vector3()),
        };
      }
      const box = new THREE.Box3();
      for (const mesh of parts) {
        localMatrix.multiplyMatrices(rootInverse, mesh.matrixWorld);
        const positions = mesh.geometry.getAttribute("position");
        if (!positions) throw new Error("Missing handle positions");
        for (let i = 0; i < positions.count; ++i) {
          vertex.fromBufferAttribute(positions, i).applyMatrix4(localMatrix);
          box.expandByPoint(vertex);
        }
      }
      return {
        anchor: root,
        center: box.getCenter(new THREE.Vector3()),
      };
    });
    return probes.map((t) => {
      action.reset().play();
      mixer.setTime(t);
      scene.updateMatrixWorld(true);
      const turn = root.getWorldQuaternion(new THREE.Quaternion());
      return [...turn.toArray(), ...handles.flatMap(({ anchor, center }) =>
        center.clone().applyMatrix4(anchor.matrixWorld).toArray())];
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
