import * as THREE from "three";
import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";

/** Read every deformed vertex from the external player in world space. */
export async function readExportSkin(
  uri: string, probes?: number[], walk?: { times: number[]; tracks: number; omit?: string },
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
    if (walk) {
      const clip = gltf.animations[0]!;
      if (clip.tracks.length !== walk.tracks)
        throw new Error("Incomplete walk.");
      for (const track of clip.tracks)
        for (const t of walk.times)
          if (!track.times.includes(Math.fround(t)))
            throw new Error("Missing walk event at " + t);
      // Emulate a recipient dropping exactly one channel from a valid file.
      if (walk.omit) {
        const bone = skin.skeleton.bones.find((joint) =>
          "/nodes/" + gltf.parser.associations.get(joint)?.nodes === walk.omit);
        if (!bone) throw new Error("Cannot locate the omitted joint.");
        clip.tracks =
          clip.tracks.filter((track) => track.name !== bone.name + ".quaternion");
        if (clip.tracks.length !== walk.tracks - 1)
          throw new Error("Expected one omitted rotation.");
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
