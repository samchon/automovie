import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  IAutoMovieHelperBone,
} from "@automovie/interface";
import * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";
import { createRigBone } from "./createRigBone";

/**
 * Build the bones of a skeleton's helpers, {@link IAutoMovieSkeleton.helpers},
 * each at its rest frame under its parent bone or an earlier helper.
 *
 * {@link createRigBone} places each. A helper whose parent is neither stands
 * under the root of the model, whose vertices it then holds at rest, and names
 * the parent as a fault.
 *
 * Each helper's frame carries a stretch bone, a child at its origin that
 * takes the helper's posed scale alone (`readHelperSkinBone`): the skin rides
 * it, scaled along the helper's axes about its origin, while the helper's own
 * children ride the unscaled frame, as the engine skins them.
 *
 * @param helpers The skeleton's helpers, parents before children.
 * @param bones The model's humanoid bones.
 * @param root The object of the model.
 * @returns The helper bones by name, in `helpers` order.
 */
export function buildSkeletonHelperBones(
  helpers: readonly IAutoMovieHelperBone[],
  bones: ReadonlyMap<AutoMovieHumanoidBone, THREE.Bone>,
  root: THREE.Object3D,
): Map<AutoMovieSkinHelperBone, THREE.Bone> {
  const built: Map<AutoMovieSkinHelperBone, THREE.Bone> = new Map();
  for (const helper of helpers) {
    const parent: THREE.Bone | undefined =
      bones.get(helper.parent as AutoMovieHumanoidBone) ??
      built.get(helper.parent as AutoMovieSkinHelperBone);
    const bone: THREE.Bone = createRigBone(helper.bone, helper.rest);
    if (parent === undefined) setDrawFault(bone, {
      code: "bone-missing",
      message: `The helper "${helper.bone}" stands on the root of the model, because the skeleton has no "${helper.parent}" to carry it.`,
    });
    const skin: THREE.Bone = new THREE.Bone();
    skin.name = helper.bone;
    skin.userData.automovieHelperSkin = true;
    bone.add(skin);
    (parent ?? root).add(bone);
    built.set(helper.bone, bone);
  }
  return built;
}
