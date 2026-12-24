import type {
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { readHelperSkinBone } from "../skeletal-pose/readHelperSkinBone";

/**
 * Remember where the parts of a model stand now, at rest, and return what brings the
 * model back there from any pose.
 *
 * Its bones come to the rests of the skeleton that is given then, because a new shape
 * moves them. A shape moves no part that hangs on its own node.
 */
export function prepareModelRest(
  { object, bones, helpers, rollHelpers = [], parts }: IAutoMovieRenderModelObject,
): (skeleton: Pick<IAutoMovieSkeleton, "bones" | "helpers"> | null) => void {
  const still = [object, ...parts.values()].map((node) => ({
    node,
    position: node.position.clone(),
    rotation: node.quaternion.clone(),
    scale: node.scale.clone(),
  }));
  return (skeleton): void => {
    for (const { node, position, rotation, scale } of still) {
      node.position.copy(position);
      node.quaternion.copy(rotation);
      node.scale.copy(scale);
      compose(node);
    }
    for (const { bone, rest } of skeleton?.bones ??
      [])
      put(bones.get(bone), rest);
    for (const { bone, rest } of skeleton?.helpers ?? []) {
      const frame: THREE.Object3D | undefined = helpers?.get(bone);
      put(frame, rest);
      const skin: THREE.Object3D | undefined = frame &&
        readHelperSkinBone(frame);
      skin?.scale.setScalar(1);
    }
    for (const { bone, helper } of rollHelpers) put(bone, helper.rest);
  };
}

function put(
  node: THREE.Object3D | undefined,
  { translation, rotation }: Pick<IAutoMovieTransform, "translation" | "rotation">,
): void {
  if (!node) return;
  node.position.set(translation.x, translation.y, translation.z);
  node.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  compose(node);
}

/** A node that composes its own matrix no more gets it written. */
function compose(node: THREE.Object3D): void {
  if (!node.matrixAutoUpdate) node.updateMatrix();
}
