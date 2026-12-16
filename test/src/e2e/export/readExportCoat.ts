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
    if (action) checkAngularRates(action.getClip());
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

/** Guard the local shortest arcs the player actually receives between keys. */
function checkAngularRates(clip: THREE.AnimationClip): void {
  let rotations = 0;
  const a = new THREE.Quaternion();
  const b = new THREE.Quaternion();
  for (const track of clip.tracks) {
    if (!(track instanceof THREE.QuaternionKeyframeTrack)) continue;
    ++rotations;
    if (track.getInterpolation() !== THREE.InterpolateLinear)
      throw new Error("Expected shortest-arc interpolation on " + track.name);
    for (let i = 1; i < track.times.length; ++i) {
      const left = track.times[i - 1]!;
      const right = track.times[i]!;
      a.fromArray(track.values, 4 * (i - 1)).normalize();
      b.fromArray(track.values, 4 * i).normalize();
      const sign = a.dot(b) < 0 ? -1 : 1;
      const chord = Math.hypot(a.x - sign * b.x, a.y - sign * b.y, a.z - sign * b.z, a.w - sign * b.w);
      // The unit quaternion chord is 2 sin(theta / 4). A constant
      // angular rate of half a turn per 30 Hz viewing interval aliases
      // the direction of motion. This is a playback screen, not a
      // biological limit or a continuous guarantee about the producer.
      const rate = 4 * Math.asin(chord / 2) / (right - left);
      if (!(right > left && rate < Math.PI * 30))
        throw new Error(JSON.stringify({ track: track.name, left, right, rate }));
    }
  }
  if (!rotations) throw new Error("The trot lost its joint rotations.");
}
