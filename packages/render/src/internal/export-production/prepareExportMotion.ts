import type {
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieKeyframe,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import { AutoMovieRenderPlayer } from "../../scene/animation/AutoMovieRenderPlayer";
import { readHelperSkinBone } from "../skeletal-pose/readHelperSkinBone";
import { isMesh } from "../three-kinds/isMesh";
import { exportFrameError } from "./exportFrameError";

/**
 * Read final local values from the same expression, joint, gaze and ROM
 * player as the viewer. Fold the player's rigid displacement into each
 * child of its root group. A skinned surface follows its joints and a
 * rigid attachment follows its parent, so neither gets a second copy.
 */
export function prepareExportMotion(
  props: AutoMovieRenderExport.IMotion,
): IAutoMovieResult<IAutoMovieExportSource.IClip, IAutoMovieExportError, null> {
  const { model, motion, source, target }: AutoMovieRenderExport.IMotion = props;
  const errors: IAutoMovieExportError[] = [];
  const skeleton: typeof model.skeleton = model.skeleton;
  if (!skeleton || skeleton.id !== motion.skeleton)
    errors.push(exportFrameError("motion.skeleton", motion.skeleton, "the selected model's skeleton"));
  if (source[0] === "model" && source[1] !== model.id)
    errors.push(exportFrameError("source", source[1], "the selected model identity"));
  if (model.origin !== "generated" || target.object.parent !== null ||
    target.afterAutoMovieFrame || target.expressionTargets?.length)
    errors.push(exportFrameError("target", model.id, "a detached generated rig without external frame hooks"));
  if (
    !(motion.duration > 0 &&
    Number.isFinite(motion.duration)) ||
    motion.keyframes.length < 2
  )
    errors.push(exportFrameError("motion", motion.id, "a positive admitted motion with at least two keys"));
  const knots: Set<number> = new Set();
  const before: Map<number, number> = new Map();
  let step: boolean = true;
  let prior: IAutoMovieKeyframe | undefined;
  for (const [index, key] of motion.keyframes.entries()) {
    if (
      !(key.time >= 0 &&
      key.time <= motion.duration &&
      (!prior ||
      key.time > prior.time))
    )
      errors.push(exportFrameError("motion.keyframes[" + index + "].time", key.time, "strictly increasing key seconds"));
    if (prior?.easing === "step") before.set(key.time, prior.time);
    else if (prior) step = false;
    knots.add(key.time);
    prior = key;
  }
  for (const time of props.times ?? []) {
    if (!(time >= 0 && time <= motion.duration))
      errors.push(exportFrameError("times", time, "a mandatory observation in this cycle"));
    knots.add(time);
  }
  const times: number[] = Array.from(knots).sort(
    (a: number, b: number): number => a - b,
  );
  const channels: IAutoMovieExportSource.IChannel[] = [];
  const reads: (() => number[] | IAutoMovieExportError)[] = [];
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  const weighted: Set<string> = new Set();
  const rolls: Map<string, THREE.Object3D> = new Map();
  for (const { bone, helper } of target.rollHelpers ??
    [])
    rolls.set(helper.name, bone);
  for (const part of model.parts) {
    if (part.attachedBone === null && (part.geometry.type !== "mesh" ||
      (!part.geometry.mesh.skin && !part.geometry.mesh.partSkin))) {
      const object: THREE.Object3D | undefined = target.parts.get(part.id);
      if (object?.parent !== target.object)
        errors.push(exportFrameError("parts." + part.id, part.id, "the original rigid part parent"));
      else root("part", part.id, object);
    }
    if (part.geometry.type !== "mesh") continue;
    const { skin, targets } = part.geometry.mesh;
    if (skin) {
      for (const joint of skin.joints) weighted.add(joint);
      // Render shares a roll bone across skins. Each exported skin owns
      // its own node and addresses that node through the part.
      for (const helper of skin.rollHelpers ?? []) {
        const bone: THREE.Object3D | undefined = rolls.get(helper.name);
        if (!bone || bone.parent !== target.bones.get(helper.parent))
          errors.push(exportFrameError("parts." + part.id, helper.name, "the skin's roll helper parent"));
        else bind("joint", helper.name, "rotation", (): number[] => bone.quaternion.toArray(), part.id);
      }
    }
    if (!targets?.length) continue;
    const slots: Map<string, (() => number)[]> = new Map();
    const names: Set<string> = new Set(
      targets.map((item: IAutoMovieMeshMorphTarget): string => item.name),
    );
    target.parts.get(part.id)?.traverse((object: THREE.Object3D): void => {
      if (
        !isMesh(object) || !object.morphTargetDictionary || !object.morphTargetInfluences
      )
        return;
      for (const [name, slot] of Object.entries(object.morphTargetDictionary))
        if (names.has(name)) {
          if (
            !Number.isInteger(slot) || slot < 0 || slot >= object.morphTargetInfluences.length
          )
            errors.push(exportFrameError("parts." + part.id, name, "an addressable weight slot"));
          else {
            const read: () => number = (): number => object.morphTargetInfluences![slot]!;
            const group: (() => number)[] | undefined = slots.get(name);
            if (group) group.push(read);
            else slots.set(name, [read]);
          }
        }
    });
    if (slots.size !== targets.length)
      errors.push(exportFrameError("parts." + part.id, slots.size, "all named target weights"));
    else {
      const ordered: (() => number)[][] = targets.map(
        (item: IAutoMovieMeshMorphTarget): (() => number)[] => slots.get(item.name)!,
      );
      bind("part", part.id, "weights", (): number[] | IAutoMovieExportError => {
        const row: number[] = [];
        for (const group of ordered) {
          const value: number = group[0]!();
          // Contact may split one logical target over multiple meshes.
          for (let i: number = 1; i < group.length; ++i)
            if (group[i]!() !== value)
              return exportFrameError("parts." + part.id, targets[row.length]!.name,
                "one weight shared across all regions of this target");
          row.push(value);
        }
        return row;
      });
    }
  }
  for (const { bone, parent } of skeleton?.bones ?? []) {
    const object: THREE.Object3D | undefined = target.bones.get(bone);
    if (
      !object ||
      object.parent !== (parent === null ? target.object : target.bones.get(parent))
    ) {
      errors.push(
        exportFrameError("bones", bone, "the original local joint parent"),
      );
      continue;
    }
    if (parent === null) root("joint", bone, object);
    else bind("joint", bone, "rotation", (): number[] => object.quaternion.toArray());
  }
  for (const { bone } of skeleton?.helpers ?? []) {
    const object: THREE.Object3D | undefined = target.helpers?.get(bone);
    if (!object) {
      errors.push(exportFrameError("helpers", bone, "the bound helper frame"));
      continue;
    }
    bind("joint", bone, "translation", (): number[] =>
      object.position.toArray(),
    );
    bind("joint", bone, "rotation", (): number[] =>
      object.quaternion.toArray(),
    );
    if (weighted.has(bone)) {
      const skin: THREE.Object3D | undefined = readHelperSkinBone(object);
      if (skin)
        bind("stretch", bone, "scale", (): number[] => skin.scale.toArray());
      else errors.push(exportFrameError("helpers", bone, "the weighted helper's scale node"));
    }
  }
  if (!skeleton || errors.length)
    return { success: false, value: null, errors };

  // Read a single cycle unwrapped so the incoming limit at a repeat
  // seam retains the last pose. The exact seam belongs to the first.
  let player: AutoMovieRenderPlayer | undefined;
  return {
    success: true,
    value: {
      id: motion.id, duration: motion.duration, channels,
      sample(
        time: number,
        side: "at" | "before" | "after",
      ): number[][] | IAutoMovieExportError {
        player ??= new AutoMovieRenderPlayer(target, skeleton,
          motion.loop === "repeat" ? { ...motion, loop: "none" } : motion,
          props.jointAxes, props.clampToRom, props.restFrames);
        const at: number = side === "before" ? (before.get(time) ?? time) :
          motion.loop === "repeat" && time === motion.duration ? 0 : time;
        player.update(at);
        const rows: number[][] = [];
        for (const read of reads) {
          const row: number[] | IAutoMovieExportError = read();
          if ("domain" in row) return row;
          rows.push(row);
        }
        return rows;
      },
    },
  };

  function root(
    kind: "joint" | "part",
    name: string,
    object: THREE.Object3D,
  ): void {
    bind(kind, name, "translation", (): number[] =>
      position.copy(object.position).applyQuaternion(target.object.quaternion).add(target.object.position).toArray(),
    );
    bind(kind, name, "rotation", (): number[] =>
      rotation.multiplyQuaternions(target.object.quaternion, object.quaternion).normalize().toArray(),
    );
  }

  function bind(
    kind: "part" | "joint" | "stretch",
    name: string,
    path: IAutoMovieExportSource.IChannel["path"],
    read: () => number[] | IAutoMovieExportError,
    owner?: string,
  ): void {
    channels.push({
      source: owner === undefined
        ? [...source, kind, name]
        : [...source, "part", owner, kind, name],
      path,
      times,
      interpolation: step ? "STEP" : "sampled",
    });
    reads.push(read);
  }
}
