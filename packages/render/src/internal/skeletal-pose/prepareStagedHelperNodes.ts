import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IStagedPose } from "./IStagedPose";
import { readHelperSkinBone } from "./readHelperSkinBone";

/**
 * Bind the nodes of the helpers that no link of the rig carries, and return what
 * writes them from a pose.
 *
 * @param nodes The helpers of the model by their ids.
 * @param rest The bones of the model at rest, in its own axes.
 * @param loose Ids of the helpers to write.
 */
export function prepareStagedHelperNodes(
  nodes: ReadonlyMap<string, THREE.Object3D>,
  { helpers = [] }: Pick<IAutoMovieSkeleton, "helpers">,
  rest: readonly IAutoMovieResolvedBone[],
  loose: ReadonlySet<string>,
): (posed: IStagedPose) => void {
  const locals: ReturnType<typeof AutoMovieGeometrySkinning.prepareHelperLocals> =
    AutoMovieGeometrySkinning.prepareHelperLocals(helpers, rest);
  const bound = helpers.flatMap(({ bone }, place) => {
    const frame: THREE.Object3D | undefined = loose.has(bone)
      ? nodes.get(bone)
      : undefined;
    return frame ? [{ place, frame, skin: readHelperSkinBone(frame) }] : [];
  });
  return ({ pose, bones }): void => {
    const placed: ReturnType<typeof locals> = locals(pose, bones);
    for (const { place, frame, skin } of bound) {
      const { translation, rotation, scale } = placed[place]!;
      frame.position.set(translation.x, translation.y, translation.z);
      frame.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      // The skin scales along the axes of the helper, and its children do not.
      skin?.scale.set(scale.x, scale.y, scale.z);
      for (const node of [frame, skin])
        if (node && !node.matrixAutoUpdate) node.updateMatrix();
    }
  };
}
