import type { AutoMovieHumanoidBone } from "@automovie/interface";
import * as THREE from "three";

/** The humanoid bones the pose pass reads, in lookup order. */
const NEEDED: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "spine",
  "neck",
  "head",
  "leftEye",
  "rightEye",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "leftThumbMetacarpal",
  "leftThumbProximal",
  "leftThumbDistal",
  "leftIndexProximal",
  "leftIndexIntermediate",
  "leftIndexDistal",
  "leftMiddleProximal",
  "leftMiddleIntermediate",
  "leftMiddleDistal",
  "leftRingProximal",
  "leftRingIntermediate",
  "leftRingDistal",
  "leftLittleProximal",
  "leftLittleIntermediate",
  "leftLittleDistal",
  "rightThumbMetacarpal",
  "rightThumbProximal",
  "rightThumbDistal",
  "rightIndexProximal",
  "rightIndexIntermediate",
  "rightIndexDistal",
  "rightMiddleProximal",
  "rightMiddleIntermediate",
  "rightMiddleDistal",
  "rightRingProximal",
  "rightRingIntermediate",
  "rightRingDistal",
  "rightLittleProximal",
  "rightLittleIntermediate",
  "rightLittleDistal",
];
const NEEDED_SET: ReadonlySet<string> = new Set<string>(NEEDED);

/**
 * The posed skeletons of a scene, each as its needed bones' world positions
 * keyed by humanoid name. Skeletons are deduplicated across the skinned
 * meshes sharing them. `updateMatrixWorld` must already have run, as it has
 * at every point a host draws.
 */
export function collectPoseCoco18Skeletons(
  scene: THREE.Scene,
): ReadonlyMap<AutoMovieHumanoidBone, THREE.Vector3>[] {
  const skeletons: Set<THREE.Skeleton> = new Set<THREE.Skeleton>();
  scene.traverse((object: THREE.Object3D): void => {
    if ((object as THREE.SkinnedMesh).isSkinnedMesh === true)
      skeletons.add((object as THREE.SkinnedMesh).skeleton);
  });
  const collected: Map<AutoMovieHumanoidBone, THREE.Vector3>[] = [];
  const world: THREE.Vector3 = new THREE.Vector3();
  for (const skeleton of skeletons) {
    const bones: Map<AutoMovieHumanoidBone, THREE.Vector3> = new Map();
    for (const bone of skeleton.bones) {
      if (!NEEDED_SET.has(bone.name)) continue;
      bones.set(
        bone.name as AutoMovieHumanoidBone,
        bone.getWorldPosition(world.clone()),
      );
    }
    if (bones.size !== 0) collected.push(bones);
  }
  return collected;
}
