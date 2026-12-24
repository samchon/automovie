import type {
  IAutoMovieExportError,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import { readHelperSkinBone } from "../skeletal-pose/readHelperSkinBone";
import { isMesh } from "../three-kinds/isMesh";
import type { IExportTrack } from "./IExportTrack";
import { exportFrameError } from "./exportFrameError";

/**
 * List every moving property of the exported hierarchy of a model: its rigid parts,
 * bones, helpers and weights.
 *
 * The rigid displacement of the model is folded into each child of its root group. A
 * part deeper in a hierarchy, as a file has it, is placed by all the nodes above it. A
 * skinned surface follows its joints and a rigid attachment follows its parent, so
 * neither gets a second copy.
 *
 * @param errors Takes what of the hierarchy the drawn model does not have.
 * @param hides Tells whether nothing of the model is there now. Given, every rigid part
 *   and the root of the bones have a scale, which is 0 meanwhile.
 * @param slides Bones that slide in their parents. The others keep their rest offset.
 */
export function listExportTracks(
  { model, source, target }: Pick<AutoMovieRenderExport.IStaged, "model" | "source" | "target">,
  errors: IAutoMovieExportError[],
  hides?: () => boolean,
  slides: ReadonlySet<string> = new Set(),
): readonly IExportTrack[] {
  const tracks: IExportTrack[] = [];
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  const weighted: Set<string> = new Set();
  const rolls: Map<string, THREE.Object3D> = new Map();
  for (const { bone, helper } of target.rollHelpers ??
    [])
    rolls.set(helper.name, bone);
  for (const part of model.parts) {
    if (part.attachedBone === null && (part.geometry.type !== "mesh" ||
      !part.geometry.mesh.skin)) {
      const object: THREE.Object3D | undefined = target.parts.get(part.id);
      if (object === undefined || !holds(object))
        errors.push(exportFrameError("parts." + part.id, part.id, "a rigid part of the drawn model"));
      else root("part", part.id, object);
    }
    if (part.geometry.type !== "mesh") continue;
    const { skin, targets } = part.geometry.mesh;
    // A skin over parts follows the tracks that those parts have.
    if (skin && !skin.binds) {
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
  for (const { bone, parent } of model.skeleton?.bones ?? []) {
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
    else {
      if (slides.has(bone))
        bind("joint", bone, "translation", (): number[] => object.position.toArray());
      bind("joint", bone, "rotation", (): number[] =>
        object.quaternion.toArray(),
      );
    }
  }
  for (const { bone } of model.skeleton?.helpers ?? []) {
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
  return tracks;

  /** Whether the model carries a node, at any depth. */
  function holds(object: THREE.Object3D): boolean {
    let above: THREE.Object3D | null = object.parent;
    while (above !== null && above !== target.object) above = above.parent;
    return above !== null;
  }

  function root(
    kind: "joint" | "part",
    name: string,
    object: THREE.Object3D,
  ): void {
    if (object.parent !== target.object) {
      nested(kind, name, object);
      return;
    }
    bind(kind, name, "translation", (): number[] =>
      position.copy(object.position).applyQuaternion(target.object.quaternion).add(target.object.position).toArray(),
    );
    bind(kind, name, "rotation", (): number[] =>
      rotation.multiplyQuaternions(target.object.quaternion, object.quaternion).normalize().toArray(),
    );
    if (hides)
      bind(kind, name, "scale", (): number[] => hides() ? [0, 0, 0] : object.scale.toArray());
  }

  /** Place a node in the model through the nodes above it. */
  function nested(
    kind: "joint" | "part",
    name: string,
    object: THREE.Object3D,
  ): void {
    const size: THREE.Vector3 = new THREE.Vector3();
    const step: THREE.Matrix4 = new THREE.Matrix4();
    const place: THREE.Matrix4 = new THREE.Matrix4();
    function read(): void {
      place.identity();
      for (
        let node: THREE.Object3D = object;
        node !== target.object;
        node = node.parent!
      )
        place.premultiply(step.compose(node.position, node.quaternion, node.scale));
      place.premultiply(
        step.compose(target.object.position, target.object.quaternion, UNIT),
      );
      place.decompose(position, rotation, size);
    }
    bind(kind, name, "translation", (): number[] => {
      read();
      return position.toArray();
    });
    bind(kind, name, "rotation", (): number[] => {
      read();
      return rotation.toArray();
    });
    bind(kind, name, "scale", (): number[] => {
      read();
      return hides?.() ? [0, 0, 0] : size.toArray();
    });
  }

  function bind(
    kind: "part" | "joint" | "stretch",
    name: string,
    path: IExportTrack["path"],
    read: IExportTrack["read"],
    owner?: string,
  ): void {
    tracks.push({
      source: owner === undefined
        ? [...source, kind, name]
        : [...source, "part", owner, kind, name],
      path,
      read,
    });
  }
}

const UNIT: THREE.Vector3 = new THREE.Vector3(1, 1, 1);
