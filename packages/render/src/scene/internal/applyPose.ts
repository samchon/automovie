import {
  AutoMovieEngineKinematics,
  AutoMovieEngineSkinning,
} from "@automovie/engine";
import {
  AutoMovieHumanoidBone,
  type IAutoMovieJointAxes,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  type IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import type * as THREE from "three";

import { AutoMovieRenderSceneMotion } from "../AutoMovieRenderSceneMotion";
import { AutoMovieRenderThreeKind } from "../AutoMovieRenderThreeKind";
import type { IAutoMovieRenderModelObject } from "../IAutoMovieRenderModelObject";
import { morphTargetDriversOf } from "./morphTargetDriversOf";

/*
 * Apply a IAutoMoviePose to a built model by running the engine's
 * forward kinematics and writing each bone's local rotation onto the
 * corresponding `THREE.Bone`. The pose's root transform (if any) is applied to
 * the model root.
 *
 * The engine owns the math (semantic angles → quaternions), so the viewer only
 * copies results onto `three.js` objects, keeping rendering a thin, swappable
 * layer over the deterministic core.
 *
 * `restFrames` optionally reads each joint angle as **clinical** and maps it
 * into the rig's rest-relative space before articulating (e.g. abduction 180
 * raises either arm overhead regardless of side); omit it to treat the pose's
 * angles as raw rig-space, the historical behaviour.
 *
 * Morph targets that `buildModel` recorded as pose-driven take the weights
 * `resolveMorphTargetWeights` computes from the same pose, so a corrective
 * follows every applied pose; expression-written targets are left alone. Every
 * skinned mesh then starts a new pose revision
 * (invalidateSkinnedPose), so its bounds and vertex queries
 * follow the pose the shader draws.
 *
 * Returns the skeleton bones the FK resolved but the model's bone map does not
 * carry (#1051). A deliberately partial imported map (a VRM without toes)
 * reports its unmapped bones every call: the host compares against what it
 * MEANT to map, so a typo in the bone map is distinguishable from an
 * intentional gap instead of both silently not articulating.
 */
export function applyPose(
  target: IAutoMovieRenderModelObject,
  pose: IAutoMoviePose,
  skeleton: IAutoMovieSkeleton,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
): AutoMovieHumanoidBone[] {
  const skipped: AutoMovieHumanoidBone[] = [];
  for (const r of AutoMovieEngineKinematics.resolvePose(
    pose,
    skeleton,
    jointAxes,
    restFrames,
  )) {
    const bone: THREE.Object3D | undefined = target.bones.get(r.bone);
    if (bone === undefined) {
      skipped.push(r.bone);
      continue;
    }
    bone.quaternion.set(
      r.localRotation.x,
      r.localRotation.y,
      r.localRotation.z,
      r.localRotation.w,
    );
  }
  // Pose-driven morph targets follow the same pose, written beside the bones.
  target.object.traverse((object: THREE.Object3D): void => {
    const drivers:
      | readonly Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[]
      | null = morphTargetDriversOf(object);
    if (drivers === null || !AutoMovieRenderThreeKind.isMesh(object)) return;
    const mesh: THREE.Mesh = object;
    if (
      mesh.morphTargetDictionary === undefined ||
      mesh.morphTargetInfluences === undefined
    )
      return;
    const weights: readonly (number | undefined)[] =
      AutoMovieEngineSkinning.resolveMorphTargetWeights(drivers, pose);
    for (let k: number = 0; k < drivers.length; ++k) {
      const weight: number | undefined = weights[k];
      const index: number | undefined =
        mesh.morphTargetDictionary[drivers[k]!.name];
      if (weight !== undefined && index !== undefined)
        mesh.morphTargetInfluences[index] = weight;
    }
  });

  // Bones and correctives moved: skinned bounds and vertex queries take a new
  // pose revision, so culling, shadows and picking read this pose.
  AutoMovieRenderSceneMotion.invalidateSkinnedPose(target.object);

  // A null root means "at the node's staged base", the engine's convention
  // (`resolvePose`/`animatedBaseAt` default it to identity, #1046). Keeping
  // the previous pose's root here would strand the model at the LAST rooted
  // pose (e.g. a walk's destination) when a gesture clip with null roots
  // takes over. Root SCALE is dropped (#1052): the engine's FK ignores it,
  // so a rendered root scale would be invisible to every validator that
  // measured the pose. The rig convention is rotation + translation only.
  const root: IAutoMovieTransform = pose.root ?? IDENTITY_ROOT;
  AutoMovieRenderSceneMotion.applyTransform(target.object, { ...root, scale: UNIT_SCALE });
  return skipped;
}

const UNIT_SCALE: IUnitScale = { x: 1, y: 1, z: 1 };
const IDENTITY_ROOT: IIdentityRoot = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: UNIT_SCALE,
};

interface IUnitScale {
  x: number;
  y: number;
  z: number;
}

interface IIdentityRootTranslation {
  x: number;
  y: number;
  z: number;
}

interface IIdentityRootRotation {
  x: number;
  y: number;
  z: number;
  w: number;
}

interface IIdentityRootScale {
  x: number;
  y: number;
  z: number;
}

interface IIdentityRoot {
  translation: IIdentityRootTranslation;
  rotation: IIdentityRootRotation;
  scale: IIdentityRootScale;
}
