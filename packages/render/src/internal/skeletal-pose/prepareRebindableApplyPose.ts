import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import { AutoMovieGeometryMotionKeys, AutoMovieGeometrySkinning } from "@automovie/geometry";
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
import type { IAutoMovieRenderModelMotion } from "../../scene/mesh/IAutoMovieRenderModelMotion";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { CONTACT_BINDING } from "./CONTACT_BINDING";
import type { IContactBinding } from "./IContactBinding";
import type { IContactMesh } from "./IContactMesh";
import type { IContactPoser } from "./IContactPoser";
import type { IPreparedPoseMorph } from "./IPreparedPoseMorph";
import type { IRebindableApplyPose } from "./IRebindableApplyPose";
import type { ISkinKeyRequest } from "./ISkinKeyRequest";
import type { ISkinKeySolver } from "./ISkinKeySolver";
import type { ISkinKeySource } from "./ISkinKeySource";
import type { ISkinSurface } from "./ISkinSurface";
import { POSE_IDENTITY_ROOT } from "./POSE_IDENTITY_ROOT";
import { POSE_UNIT_SCALE } from "./POSE_UNIT_SCALE";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { applySceneObjectTransform } from "./applySceneObjectTransform";
import { listMotionPoses } from "./listMotionPoses";
import { morphTargetDriversOf } from "./morphTargetDriversOf";
import { prepareRenderRig } from "./prepareRenderRig";
import { prepareSkinKeyMiss } from "./prepareSkinKeyMiss";
import { prepareSkinKeySolver } from "./prepareSkinKeySolver";
import { readRenderRig } from "./readRenderRig";
import { writeExpressionWeights } from "./writeExpressionWeights";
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
  playback?: Pick<IAutoMovieCompilerMotion.IRig, "clampToRom" | "expressionJoints" | "visemeJoints" | "visemeTargets" | "facialChannels" | "lookAt">,
): IRebindableApplyPose {
  let activeRestFrames:
    | Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>>
    | undefined = restFrames;
  function bind(source: IAutoMovieSkeleton): IAutoMovieCompilerMotion.IRigReader {
    return prepareRenderRig({
      skeleton: source,
      ...(jointAxes === undefined ? {} : { jointAxes }),
      ...(activeRestFrames === undefined ? {} : { restFrames: activeRestFrames }),
      ...playback,
    });
  }
  let reader: IAutoMovieCompilerMotion.IRigReader = bind(skeleton);
  const { topology } = reader;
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
  const helpers: readonly IAutoMovieHelperBone[] = skeleton.helpers ?? [];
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
  const expressionMeshes: THREE.Mesh[] = [];
  const morphs: IPreparedPoseMorph[] = [];
  const contacts: IContactPoser[] = [];
  /** Each contact's key solver, with the shape it was prepared from. */
  const keySolvers: (readonly [ISkinKeySource, ISkinKeySolver] | undefined)[] = [];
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
    if (playback && isMesh(object)) expressionMeshes.push(object);
    if (isAutoMovieSkinnedMesh(object)) posedMeshes.push(object);
    else if (isSkinnedMesh(object)) foreignSkinnedMeshes.push(object);
    const bind: IContactBinding | null | undefined = object[CONTACT_BINDING];
    if (bind !== undefined) {
      if (bind !== null) contacts.push(bind());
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
      read: AutoMovieGeometrySkinning.prepareMorphTargetWeights(drivers),
    });
  });

  function apply(
    applied: IAutoMoviePose,
    onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
  ): AutoMovieHumanoidBone[] {
    write(readRenderRig(reader, { pose: applied }), onContact);
    return [...skipped];
  }

  function play(input: IAutoMovieCompilerMotion.IRigPose): IAutoMovieCompilerMotion.IRigSample {
    const sample: IAutoMovieCompilerMotion.IRigSample = readRenderRig(reader, input);
    writeExpressionWeights(target, expressionMeshes, sample.weights);
    write(sample);
    return sample;
  }

  function prepare({ interval: { start, end }, read }: IAutoMovieRenderModelMotion): ReturnType<IRebindableApplyPose["prepare"]> {
    if (contacts.length === 0) return play;
    const steps: number = Math.max(1, Math.ceil((end - start) / POSE_STEP));
    const secondOf = (pose: number): number =>
      pose === steps ? end : start + (pose * (end - start)) / steps;
    const sampleOf = (pose: number): IAutoMovieCompilerMotion.IRigSample =>
      readRenderRig(reader, read(secondOf(pose)));
    const samples: IAutoMovieCompilerMotion.IRigSample[] = Array.from(
      { length: steps + 1 },
      (_: unknown, pose: number): IAutoMovieCompilerMotion.IRigSample => sampleOf(pose),
    );
    const poses: readonly Float64Array[] = listMotionPoses(samples);
    // A mouth needs keys at every syllable that the body around it does not.
    const tracks: readonly {
      readonly second: number;
      readonly value: ISkinSurface;
    }[][] = contacts.map((contact: IContactPoser, index: number) => {
      const source: ISkinKeySource = contact.source();
      const solver: ISkinKeySolver = keySolverOf(source, index);
      const requestOf = (pose: number): ISkinKeyRequest => {
        const sample: IAutoMovieCompilerMotion.IRigSample = samples[pose] ?? sampleOf(pose);
        writeExpressionWeights(target, expressionMeshes, sample.weights);
        return contact.request(sample.pose, sample.bones);
      };
      return AutoMovieGeometryMotionKeys.select(
        poses,
        (pose: number): ISkinSurface => solver.solve(requestOf(pose)),
        prepareSkinKeyMiss(source.reach, source.mesh.positions.length / 3),
        SURFACE_TOLERANCE,
      ).map(({ pose, value }) => ({
        second: secondOf(pose),
        value: solver.shade(requestOf(pose), value),
      }));
    });

    return (input: IAutoMovieCompilerMotion.IRigPose, second: number): void => {
      if (second < start || second > end) {
        play(input);
        return;
      }
      const sample: IAutoMovieCompilerMotion.IRigSample = readRenderRig(reader, input);
      writeExpressionWeights(target, expressionMeshes, sample.weights);
      write(sample, undefined, (contact: IContactPoser, index: number): void => {
        const keys: (typeof tracks)[number] = tracks[index]!;
        const next: number = keys.findIndex((key): boolean => key.second > second);
        const to: (typeof keys)[number] = next === -1 ? keys.at(-1)! : keys[next]!;
        const from: (typeof keys)[number] = next === -1 ? to : keys[next - 1]!;
        contact.replay(
          sample.pose,
          from.value,
          to.value,
          from === to ? 0 : (second - from.second) / (to.second - from.second),
        );
      });
    };
  }

  function keySolverOf(source: ISkinKeySource, index: number): ISkinKeySolver {
    const known: (typeof keySolvers)[number] = keySolvers[index];
    if (known !== undefined && known[0] === source) return known[1];
    const solver: ISkinKeySolver = prepareSkinKeySolver(source);
    keySolvers[index] = [source, solver];
    return solver;
  }

  function write(
    sample: IAutoMovieCompilerMotion.IRigSample,
    onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
    draw: (contact: IContactPoser, index: number) => void = (contact: IContactPoser): void =>
      contact(sample.pose, sample.bones, onContact),
  ): void {
    const { pose, bones: resolved } = sample;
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
        AutoMovieGeometrySkinning.resolveRollHelperRotation(
          sourceRestLocal,
          source.localRotation,
          helper,
        );
      bone.quaternion.set(local.x, local.y, local.z, local.w);
    }
    if (helperObjects.length !== 0) {
      const locals: readonly IAutoMovieTransform[] = sample.helpers;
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

    for (let i: number = 0; i < contacts.length; ++i) draw(contacts[i]!, i);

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
  }

  function rebind(
    patched: IAutoMovieSkeleton,
    nextRestFrames?: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    >,
  ): void {
    if (nextRestFrames !== undefined) activeRestFrames = nextRestFrames;
    reader = bind(patched);
    for (let i: number = 0; i < rollHelpers.length; ++i) {
      const entry = rollHelpers[i]!;
      entry.sourceRestLocal =
        patched.bones[entry.sourceBoneIndex]!.rest.rotation;
    }
  }

  return { apply, play, prepare, rebind };
}

/**
 * Seconds between the poses that choose a motion's keys: a fifth of the
 * quickest change a face makes, the closing lid of a blink, about 0.1 s
 * (VanderWerf et al. 2003, "Eyelid movements: behavioral studies of blinking in
 * humans under different stimulus conditions").
 */
const POSE_STEP: number = 0.02;

/** How far the drawn skin may lie from the solved one between keys, metres. */
const SURFACE_TOLERANCE: number = 0.005;
