import type {
  IAutoMovieRigLoose,
  IAutoMovieRigLooseMatter,
  IAutoMovieStagedLoose,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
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
 * @param rest The same rest points in object coordinates that the loose surface uses.
 * @param every Parts of this model, including the children that are separate parts.
 */
export function followCarriedParts(
  loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>,
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  root: THREE.Matrix4,
  own: (resource: IOwnedResource) => void,
  rest: Float32Array,
  every: ReadonlySet<THREE.Object3D>,
): ICarriedParts {
  const turn: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(
    root,
  );
  const riders: readonly IRider[] = (loose.carries ?? []).flatMap(
    (
      { part, points, bends }: IAutoMovieRigLooseMatter.ICarried,
    ): readonly IRider[] => {
      const node: THREE.Object3D | undefined = parts.get(part);
      if (!node) return [];
      // One that is hidden with its matter now was shown before that.
      if (node.userData[GONE] === true) node.visible = true;
      delete node.userData[GONE];
      const pieces: readonly ICarriedPart[] = bends
        ? meshesOf(node, every).map((mesh: THREE.Mesh): ICarriedPart => bendCarriedPart(loose, object, mesh, rest))
        : [moveCarriedPart(
          loose, object, node, meshesOf(node, every).filter(isAutoMovieSkinnedMesh), points, rest, turn,
        )];
      for (const piece of pieces) own(piece);
      return [{ node, visible: node.visible, pieces }];
    },
  );
  return {
    learn: (
      blocks: readonly IAutoMovieStagedLoose[],
    ): ReturnType<ICarriedParts["learn"]> => {
      const writes: readonly (readonly ReturnType<ICarriedPart["learn"]>[])[] = riders.map(
        ({ pieces }: IRider): readonly ReturnType<ICarriedPart["learn"]>[] =>
          pieces.map((piece: ICarriedPart): ReturnType<ICarriedPart["learn"]> => piece.learn(blocks)),
      );
      return (
        points: Float32Array | null,
        cells: Uint32Array | null | undefined,
        across?: Float32Array,
      ): void => {
        for (const [i, { node, visible }] of riders.entries()) {
          const pieces: readonly ReturnType<ICarriedPart["learn"]>[] = writes[i]!;
          let left: boolean = pieces.length === 0;
          if (cells !== undefined)
            for (const write of pieces)
              if (write(points, cells, across)) left = true;
          node.visible = visible && left;
          node.userData[GONE] = visible && !left;
        }
      };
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
