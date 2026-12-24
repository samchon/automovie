import * as THREE from "three";
import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";

/** Read every deformed vertex from the external player in world space. */
export async function readExportSkin(
  uri: string, probes?: number[], play?: { times: number[]; tracks: number },
  observe?: (skin: THREE.SkinnedMesh, gltf: GLTF, rest: boolean) => void,
): Promise<number[]> {
  const gltf: GLTF = await new GLTFLoader().loadAsync(uri);
  if (gltf.animations.length !== (probes ? 1 : 0))
    throw new Error("Unexpected skin animation count.");
  const meshes: THREE.Object3D[] = gltf.scene.getObjectsByProperty(
    "isSkinnedMesh",
    true,
  );
  const skin: THREE.Object3D | undefined = meshes[0];
  if (meshes.length !== 1 || !(skin instanceof THREE.SkinnedMesh))
    throw new Error("Expected one articulated skin.");
  const vertices: number[] = [];
  const position: THREE.Vector3 = new THREE.Vector3();
  const count: number = skin.geometry.getAttribute("position").count;
  const mixer = new THREE.AnimationMixer(gltf.scene);
  try {
    if (play) {
      const { tracks } = gltf.animations[0]!;
      if (tracks.length !== play.tracks)
        throw new Error(`The clip has ${tracks.length} tracks of ${play.tracks}.`);
      for (const track of tracks) {
        const stored: Set<number> = new Set(track.times);
        for (const t of play.times)
          if (!stored.has(Math.fround(t)))
            throw new Error("Missing key at " + t);
      }
    }
    const action = probes && mixer.clipAction(gltf.animations[0]!);
    if (action) {
      checkAngularRates(action.getClip());
      action.clampWhenFinished = true;
      action.setLoop(THREE.LoopOnce, 1);
    }
    if (observe) {
      gltf.scene.updateMatrixWorld(true);
      observe(skin, gltf, true);
    }
    for (const t of probes ?? [0]) {
      action?.reset().play();
      mixer.setTime(t);
      gltf.scene.updateMatrixWorld(true);
      observe?.(skin, gltf, false);
      for (let i: number = 0; i < count; ++i) {
        skin.getVertexPosition(i, position).applyMatrix4(skin.matrixWorld);
        vertices.push(position.x, position.y, position.z);
      }
    }
    return vertices;
  } finally {
    mixer.stopAllAction();
    mixer.uncacheRoot(gltf.scene);
    skin.skeleton.dispose();
    for (
      const mesh of
      gltf.scene.getObjectsByProperty("isMesh", true) as THREE.Mesh[]
    ) {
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
      const chord = Math.hypot(
        a.x - sign * b.x,
        a.y - sign * b.y,
        a.z - sign * b.z,
        a.w - sign * b.w,
      );
      // The unit quaternion chord is 2 sin(theta / 4). A constant
      // angular rate of half a turn per 30 Hz viewing interval aliases
      // the direction of motion. This is a playback screen, not a
      // biological limit or a continuous guarantee about the producer.
      const rate = 4 * Math.asin(chord / 2) / (right - left);
      if (!(right > left && rate < Math.PI * 30))
        throw new Error(JSON.stringify({ track: track.name, left, right, rate }));
    }
  }
  if (!rotations) throw new Error("The motion lost its joint rotations.");
}
