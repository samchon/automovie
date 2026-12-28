import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { readRigRest } from "./readRigRest";

/**
 * Remember where the parts of a model stand now, at rest, and return what brings the
 * model back there from any pose.
 *
 * Its links come to the rest of the rig that the model has then, because a new shape
 * moves them. A shape moves no part that hangs on its own node.
 */
export function prepareModelRest(
  built: Pick<IAutoMovieRenderModelObject, "object" | "bones" | "parts" | "rig">,
): () => void {
  const { object, bones, parts } = built;
  const still = [object, ...parts.values()].map((node) => ({
    node,
    position: node.position.clone(),
    rotation: node.quaternion.clone(),
    scale: node.scale.clone(),
  }));
  return (): void => {
    for (const { node, position, rotation, scale } of still) {
      node.scale.copy(scale);
      put(node, { position, rotation });
    }
    if (!built.rig) return;
    const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(built.rig);
    for (const { id, local } of readRigRest(poser).links) {
      const bone: THREE.Object3D | undefined = bones.get(id);
      if (bone) put(bone, local);
    }
  };
}

function put(
  node: THREE.Object3D,
  { position, rotation }: IAutoMovieRigidTransform,
): void {
  node.position.copy(position);
  node.quaternion.copy(rotation);
  // A node that composes its own matrix no more gets it written.
  if (!node.matrixAutoUpdate) node.updateMatrix();
}
