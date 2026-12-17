import {
  AutoMovieCoreKinematics,
  AutoMovieCoreSkinning,
} from "@automovie/core";
import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHelperBone,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieSkinRollHelper,
  IAutoMovieTransform,
  type IAutoMovieJointAxes,
  type IAutoMovieRestFrame,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { CONTACT_BINDING } from "./CONTACT_BINDING";
import type { IContactBinding } from "./IContactBinding";
import type { IContactMesh } from "./IContactMesh";
import type { IPreparedPoseMorph } from "./IPreparedPoseMorph";
import type { IRebindableApplyPose } from "./IRebindableApplyPose";
import { POSE_IDENTITY_ROOT } from "./POSE_IDENTITY_ROOT";
import { POSE_UNIT_SCALE } from "./POSE_UNIT_SCALE";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { applySceneObjectTransform } from "./applySceneObjectTransform";
import { morphTargetDriversOf } from "./morphTargetDriversOf";
import { readHelperSkinBone } from "./readHelperSkinBone";

/**
 * Prepare a bound pose writer whose invariant topology, scene bindings,
 * pose-driven morph readers and contact projectors are constructed once, and
 * whose rest-dependent FK and helper readers can be rebound in place by
 * `applyShape` without traversing the scene or re-instantiating contacts
 * (#5154).
 */
export function prepareRebindableApplyPose(
  target: IAutoMovieRenderModelObject,
  skeleton: IAutoMovieSkeleton,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
  >,
): IRebindableApplyPose {
  const topology = AutoMovieCoreKinematics.indexSkeletonTopology(skeleton);
  let activeRestFrames:
    | Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>>
    | undefined = restFrames;
  let resolve = AutoMovieCoreKinematics.prepareResolvePose(
    skeleton,
    jointAxes,
    activeRestFrames,
    topology,
  );
  const bones = topology.reachableBones.map((bone) => ({
    bone,
    object: target.bones.get(bone),
  }));
  const skipped = bones
    .filter(({ object }) => object === undefined)
    .map(({ bone }) => bone);
  const boneIndexByName: Map<AutoMovieHumanoidBone, number> = new Map(
    skeleton.bones.map(
      (b: IAutoMovieBone, index: number): [AutoMovieHumanoidBone, number] => [
        b.bone,
        index,
      ],
    ),
  );
  const resolvedIndexByBone: Map<AutoMovieHumanoidBone, number> = new Map(
    topology.reachableBones.map(
      (
        bone: AutoMovieHumanoidBone,
        index: number,
      ): [AutoMovieHumanoidBone, number] => [bone, index],
    ),
  );
  const rollHelpers: readonly {
    bone: THREE.Object3D;
    helper: IAutoMovieSkinRollHelper;
    sourceIndex: number;
    sourceBoneIndex: number;
    sourceRestLocal: IAutoMovieQuaternion;
  }[] = (target.rollHelpers ?? []).flatMap(({ bone, helper }) => {
    const sourceIndex: number | undefined = resolvedIndexByBone.get(
      helper.source,
    );
    const sourceBoneIndex: number | undefined = boneIndexByName.get(
      helper.source,
    );
    if (sourceIndex === undefined || sourceBoneIndex === undefined) return [];
    return [
      {
        bone,
        helper,
        sourceIndex,
        sourceBoneIndex,
        sourceRestLocal: skeleton.bones[sourceBoneIndex]!.rest.rotation,
      },
    ];
  });
  // The drivers read and the twist helpers compose their sources' clinical
  // angles through the same axes and rest frames as the engine's skin.
  let follow: (pose: IAutoMoviePose) => IAutoMoviePose =
    AutoMovieCoreKinematics.prepareResolveHelperFollow(
      skeleton,
      jointAxes,
      activeRestFrames,
    );
  // `skeletonJointAxes` reads `bone.axes` only, never `bone.rest`, so `axes`
  // and every bound contact projector stay invariant across rest-shape updates.
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    AutoMovieCoreKinematics.skeletonJointAxes(skeleton, jointAxes);
  const helpers: readonly IAutoMovieHelperBone[] = skeleton.helpers ?? [];
  let helperLocals: (
    pose: Pick<IAutoMoviePose, "helpers">,
    posed?: readonly IAutoMovieResolvedBone[],
  ) => readonly Pick<
    IAutoMovieTransform,
    "translation" | "rotation" | "scale"
  >[] = AutoMovieCoreSkinning.prepareHelperLocals(
    helpers,
    helpers.length === 0
      ? undefined
      : resolve({ skeleton: skeleton.id, root: null, joints: [] }),
    axes,
  );
  const helperObjects: readonly {
    frame: THREE.Object3D | undefined;
    skin: THREE.Object3D | undefined;
  }[] = helpers.map((helper: IAutoMovieHelperBone) => {
    const frame: THREE.Object3D | undefined = target.helpers?.get(helper.bone);
    return {
      frame,
      skin: frame === undefined ? undefined : readHelperSkinBone(frame),
    };
  });
  const morphs: IPreparedPoseMorph[] = [];
  const contacts: ReturnType<IContactBinding>[] = [];
  const posedMeshes: PosedSkinnedMesh[] = [];
  const foreignSkinnedMeshes: THREE.SkinnedMesh[] = [];
  const rootTransform: {
    translation: IAutoMovieTransform["translation"];
    rotation: IAutoMovieTransform["rotation"];
    scale: IAutoMovieTransform["scale"];
  } = {
    translation: POSE_IDENTITY_ROOT.translation,
    rotation: POSE_IDENTITY_ROOT.rotation,
    scale: POSE_UNIT_SCALE,
  };

  target.object.traverse((object: IContactMesh): void => {
    if (isAutoMovieSkinnedMesh(object)) posedMeshes.push(object);
    else if (isSkinnedMesh(object)) foreignSkinnedMeshes.push(object);
    const bind: IContactBinding | null | undefined = object[CONTACT_BINDING];
    if (bind !== undefined) {
      if (bind !== null) contacts.push(bind(axes));
      return;
    }
    const drivers:
      | readonly Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[]
      | null = morphTargetDriversOf(object);
    if (drivers === null || !isMesh(object)) return;
    const mesh: THREE.Mesh = object;
    if (
      mesh.morphTargetDictionary === undefined ||
      mesh.morphTargetInfluences === undefined
    )
      return;
    const dictionary = mesh.morphTargetDictionary;
    morphs.push({
      mesh,
      indices: drivers.map((driver) => dictionary[driver.name]),
      read: AutoMovieCoreSkinning.prepareMorphTargetWeights(drivers),
    });
  });

  function apply(
    applied: IAutoMoviePose,
    onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
  ): AutoMovieHumanoidBone[] {
    const pose: IAutoMoviePose = follow(applied);
    const resolved: readonly IAutoMovieResolvedBone[] = resolve(pose);
    for (let index: number = 0; index < resolved.length; ++index) {
      const bone = bones[index]!.object;
      if (bone === undefined) continue;
      const r: IAutoMovieResolvedBone = resolved[index]!;
      bone.quaternion.set(
        r.localRotation.x,
        r.localRotation.y,
        r.localRotation.z,
        r.localRotation.w,
      );
    }
    for (let i: number = 0; i < rollHelpers.length; ++i) {
      const { bone, helper, sourceIndex, sourceRestLocal } = rollHelpers[i]!;
      const source = resolved[sourceIndex];
      if (source === undefined) continue;
      const local: IAutoMovieQuaternion =
        AutoMovieCoreSkinning.resolveRollHelperRotation(
          sourceRestLocal,
          source.localRotation,
          helper,
        );
      bone.quaternion.set(local.x, local.y, local.z, local.w);
    }
    if (helperObjects.length !== 0) {
      const locals: readonly Pick<
        IAutoMovieTransform,
        "translation" | "rotation" | "scale"
      >[] = helperLocals(pose, resolved);
      for (let index: number = 0; index < helperObjects.length; ++index) {
        const { frame, skin } = helperObjects[index]!;
        const local = locals[index];
        if (frame === undefined || local === undefined) continue;
        frame.position.set(
          local.translation.x,
          local.translation.y,
          local.translation.z,
        );
        frame.quaternion.set(
          local.rotation.x,
          local.rotation.y,
          local.rotation.z,
          local.rotation.w,
        );
        // The skin scales along the helper's posed axes; its children ride
        // the unscaled frame.
        skin?.scale.set(local.scale.x, local.scale.y, local.scale.z);
      }
    }
    for (let i: number = 0; i < morphs.length; ++i) {
      const { mesh, indices, read } = morphs[i]!;
      const influences = mesh.morphTargetInfluences;
      if (influences === undefined) continue;
      const weights = read(pose);
      for (let at: number = 0; at < indices.length; ++at) {
        const index = indices[at];
        const weight = weights[at];
        if (weight !== undefined && index !== undefined)
          influences[index] = weight;
      }
    }

    for (let i: number = 0; i < contacts.length; ++i)
      contacts[i]!(pose, resolved, onContact);

    // Bones and correctives moved: culling, shadows and picking use this pose.
    for (let i: number = 0; i < posedMeshes.length; ++i)
      posedMeshes[i]!.invalidatePose();
    for (let i: number = 0; i < foreignSkinnedMeshes.length; ++i)
      PosedSkinnedMesh.clearBounds(foreignSkinnedMeshes[i]!);

    // A null root puts the actor at its staged base. Root scale is excluded
    // because the resolved bone transforms use rotation and translation only.
    const root: IAutoMovieTransform = pose.root ?? POSE_IDENTITY_ROOT;
    rootTransform.translation = root.translation;
    rootTransform.rotation = root.rotation;
    applySceneObjectTransform(target.object, rootTransform);
    return [...skipped];
  }

  function rebind(
    patched: IAutoMovieSkeleton,
    nextRestFrames?: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    >,
  ): void {
    if (nextRestFrames !== undefined) activeRestFrames = nextRestFrames;
    // `indexSkeletonTopology` holds direct `IAutoMovieBone` references, and
    // `prepareApplyShape` replaces entries inside `patched.bones` in place, so
    // re-index the topology on every rebind to pick up updated rest translations
    // and rotations for both `resolve` and `helperLocals`.
    const nextTopology = AutoMovieCoreKinematics.indexSkeletonTopology(patched);
    resolve = AutoMovieCoreKinematics.prepareResolvePose(
      patched,
      jointAxes,
      activeRestFrames,
      nextTopology,
    );
    for (let i: number = 0; i < rollHelpers.length; ++i) {
      const entry = rollHelpers[i]!;
      entry.sourceRestLocal =
        patched.bones[entry.sourceBoneIndex]!.rest.rotation;
    }
    if (nextRestFrames !== undefined && (patched.drivers?.length ?? 0) > 0)
      follow = AutoMovieCoreKinematics.prepareResolveHelperFollow(
        patched,
        jointAxes,
        activeRestFrames,
      );
    if (helpers.length !== 0)
      helperLocals = AutoMovieCoreSkinning.prepareHelperLocals(
        helpers,
        resolve({ skeleton: patched.id, root: null, joints: [] }),
        axes,
      );
  }

  return { apply, rebind };
}
