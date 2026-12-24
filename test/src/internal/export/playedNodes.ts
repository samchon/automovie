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
 * link or part in the order of `playedFrames`.
 *
 * The chain is composed here from the local values, apart from the package that
 * moves the model and from the exporter.
 */
export function playedNodes(
  played: IPlayedModel,
  frame: IPlayedModel.IFrame,
): THREE.Matrix4[] {
  const root: THREE.Matrix4 = matrix(frame.root);
  if (frame.links === undefined) {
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
  const { links, joints = [] } = played.model.rig!.rig;
  const parents: ReadonlyMap<string, string> = new Map(
    joints.map(({ child, parent }): [string, string] => [child, parent]),
  );
  const local: ReadonlyMap<string, THREE.Matrix4> = new Map(
    links.map(({ id }, i): [string, THREE.Matrix4] => [id, matrix(frame.links![i]!)]),
  );
  // A rig may list a link before the one that carries it.
  const place = (id: string): THREE.Matrix4 => {
    const parent: string | undefined = parents.get(id);
    return (parent === undefined ? root : place(parent)).clone().multiply(local.get(id)!);
  };
  return [root, ...links.map(({ id }): THREE.Matrix4 => place(id))];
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
