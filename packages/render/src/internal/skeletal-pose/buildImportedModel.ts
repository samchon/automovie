import type { AutoMovieHumanoidBone } from "@automovie/interface";
import * as THREE from "three";
import type { IAutoMovieRenderImportedModelOptions } from "../../scene/IAutoMovieRenderImportedModelOptions";
import type { IAutoMovieRenderModelObject } from "../../scene/IAutoMovieRenderModelObject";
import { AUTOMOVIE_HUMANOID_BONE_SLOTS } from "./AUTOMOVIE_HUMANOID_BONE_SLOTS";

/**
 * Wrap an imported runtime object as an {@link IAutoMovieRenderModelObject}. The
 * loader remains with the host application. The viewer receives a root
 * wrapper, normalized humanoid bones, and optional expression/frame hooks so
 * imported assets use the same pose path as generated models.
 */
export function buildImportedModel(
  options: IAutoMovieRenderImportedModelOptions,
): IAutoMovieRenderModelObject {
  /*
   * Wrap an imported runtime object as an IAutoMovieRenderModelObject.
   * The wrapper isolates caller-owned root transforms, normalizes supported
   * humanoid bones, and carries expression targets and frame callbacks through.
   * Imported content remains one runtime object, without part-addressable
   * children.
   */
  return {
    // ALWAYS wrap (#1047): `applyPose` writes `pose.root` onto the model root's
    // local transform, and adopting a caller's Group directly (GLTFLoader's
    // `gltf.scene`, three-vrm's π-yawed VRM0 root) would stomp caller-owned
    // state, the same asset composed differently on an incidental instanceof.
    object: wrapObject(options.object),
    bones: normalizeBones(options.bones),
    // An imported appearance is one runtime object rather than the authored
    // parts a generated model is built from, so there is nothing here to address
    // by part id. A prop drawing imported bytes therefore cannot hang a joint on
    // a named piece of them; its articulation still turns, and what it turns is
    // whatever the joint's own subtree holds.
    parts: new Map(),
    expressionTargets: options.expressionTargets,
    afterAutoMovieFrame: options.afterAutoMovieFrame,
  };
}

function wrapObject(object: THREE.Object3D): THREE.Group {
  const group: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
  group.name = object.name === "" ? "imported" : `${object.name}:runtime`;
  group.add(object);
  return group;
}

function isHumanoidBone(text: string): text is AutoMovieHumanoidBone {
  return AUTOMOVIE_HUMANOID_BONE_SLOTS.has(text);
}

function normalizeBones(
  input: IAutoMovieRenderImportedModelOptions["bones"],
): Map<AutoMovieHumanoidBone, THREE.Object3D> {
  const bones: Map<
    AutoMovieHumanoidBone,
    THREE.Object3D<THREE.Object3DEventMap>
  > = new Map<AutoMovieHumanoidBone, THREE.Object3D>();
  if (input === undefined) return bones;
  for (const [bone, node] of Object.entries(input))
    if (isHumanoidBone(bone) && node !== null && node !== undefined)
      bones.set(bone, node);
  return bones;
}
