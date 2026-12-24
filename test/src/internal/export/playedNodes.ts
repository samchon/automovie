import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";

import type { IPlayedModel } from "./IPlayedModel";
import { playedFrames } from "./playedFrames";

/**
 * Place every moving frame of a model in the world: the root first, then each
 * bone or part in the order of `playedFrames`.
 *
 * The chain is composed here from the rest pose and the local values, apart from
 * the package that moves the model and from the exporter.
 */
export function playedNodes(
  played: IPlayedModel,
  frame: IPlayedModel.IFrame,
): THREE.Matrix4[] {
  const root: THREE.Matrix4 = matrix(frame.root);
  if (frame.joints === undefined) {
    const parts: Map<string, IAutoMovieModelPart> = new Map(
      (frame.parts ?? played.model.parts).map(
        (part: IAutoMovieModelPart): [string, IAutoMovieModelPart] => [
          part.id,
          part,
        ],
      ),
    );
    return [root, ...playedFrames(played.model).map((
      id: string,
    ): THREE.Matrix4 => {
      const { transform }: IAutoMovieModelPart = parts.get(id)!;
      return transform ? root.clone().multiply(matrix(transform)) : root;
    })];
  }
  const placed: Map<string, THREE.Matrix4> = new Map();
  for (
    const [i, { bone, parent, rest }] of
    played.model.skeleton!.bones.entries()
  )
    placed.set(bone, (parent === null ? root : placed.get(parent)!).clone()
      .multiply(matrix({ translation: rest.translation, rotation: frame.joints[i]! })));
  return [root, ...placed.values()];
}

function matrix(
  { translation, rotation }: Pick<IAutoMovieTransform, "translation"> & { readonly rotation: Readonly<IAutoMovieQuaternion> },
): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(translation.x, translation.y, translation.z),
    new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w).normalize(),
    new THREE.Vector3(1, 1, 1),
  );
}
