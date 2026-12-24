import type { IAutoMovieRigLoose, IAutoMovieRigLooseMatter } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { ICarriedPart } from "./ICarriedPart";
import type { ICarriedParts } from "./ICarriedParts";
import { bendCarriedPart } from "./bendCarriedPart";
import { meshesOf } from "./meshesOf";
import { moveCarriedPart } from "./moveCarriedPart";

/**
 * Let the parts of a model that lie on loose matter follow it. A stiff one, such as a badge
 * on a coat, moves with the points that carry it. One that bends, such as a tape on a net,
 * follows the matter with each of its vertices.
 *
 * Each part keeps where it lies on the matter at rest, so the model has to be at rest now. A
 * part whose matter was cut away altogether is not drawn.
 *
 * @param root Where the root link stands in the object of the model at rest.
 * @param own Takes what is made here and has to be released with the model.
 */
export function followCarriedParts(
  loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>,
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  root: THREE.Matrix4,
  own: (resource: IOwnedResource) => void,
): ICarriedParts {
  const turn: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(root);
  const rest: Float32Array = new Float32Array(loose.rest.length);
  const point: THREE.Vector3 = new THREE.Vector3();
  for (let first: number = 0; first < rest.length; first += 3)
    point.fromArray(loose.rest, first).applyMatrix4(root).toArray(rest, first);
  const every: ReadonlySet<THREE.Object3D> = new Set(parts.values());
  const riders: readonly IRider[] = (loose.carries ?? []).flatMap(
    ({ part, points, bends }: IAutoMovieRigLooseMatter.ICarried): readonly IRider[] => {
      const node: THREE.Object3D | undefined = parts.get(part);
      if (!node) return [];
      // One that is hidden with its matter now was shown before that.
      if (node.userData[GONE] === true) node.visible = true;
      delete node.userData[GONE];
      const pieces: readonly ICarriedPart[] = bends
        ? meshesOf(node, every).map((mesh): ICarriedPart => bendCarriedPart(loose, object, mesh, rest))
        : [moveCarriedPart(loose, object, node, points, rest, turn)];
      for (const piece of pieces) own(piece);
      return [{ node, visible: node.visible, pieces }];
    },
  );
  return {
    learn: (blocks): void => {
      for (const { pieces } of riders) for (const piece of pieces) piece.learn(blocks);
    },
    write: (points, cells): void => {
      for (const { node, visible, pieces } of riders) {
        const left: readonly boolean[] = pieces.map((piece): boolean => piece.write(points, cells));
        const gone: boolean = left.length > 0 && !left.includes(true);
        node.visible = visible && !gone;
        node.userData[GONE] = visible && gone;
      }
    },
  };
}

/** The mark on a part that is hidden because its matter was cut away. */
const GONE: string = "automovieCarriedGone";

/** One part that lies on the matter. */
interface IRider {
  readonly node: THREE.Object3D;
  /** Whether it is shown at rest. */
  readonly visible: boolean;
  /** Its meshes when it bends, or itself. */
  readonly pieces: readonly ICarriedPart[];
}
