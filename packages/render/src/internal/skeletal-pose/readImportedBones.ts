import type {
  IAutoMovieImportedHumanoidBone,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderImportedModel } from "../../scene/mesh/AutoMovieRenderImportedModel";
import { mapImportedBones } from "./mapImportedBones";

/**
 * Map loaded glTF/VRM nodes onto the joints that a rig asks for.
 * The exact name of any joint works; common Blender and Mixamo
 * names for major body chains use the supported aliases. The first loaded
 * node wins for each slot so separate clothing skins cannot replace the body
 * rig accidentally. Inspected slots bind by file node and read no name.
 */
export function readImportedBones(
  props: AutoMovieRenderImportedModel.IMapBonesProps,
): Map<string, THREE.Object3D> {
  if (props.inspected === undefined)
    return mapImportedBones(props.object, props.slots);
  const { bones, nodeOf }: AutoMovieRenderImportedModel.IInspectedBones =
    props.inspected;
  const objects: Map<number, THREE.Object3D> = new Map();
  props.object.traverse((object: THREE.Object3D): void => {
    const node: number | undefined = nodeOf(object);
    if (node !== undefined && objects.has(node) === false)
      objects.set(node, object);
  });
  const requested: Set<string> = new Set(props.slots);
  return new Map(
    bones.flatMap(
      ({
        bone,
        node,
      }: Pick<IAutoMovieImportedHumanoidBone, "bone" | "node">): [
        string,
        THREE.Object3D,
      ][] => {
        const object: THREE.Object3D | undefined = objects.get(node);
        return object !== undefined && requested.has(bone)
          ? [[bone, object]]
          : [];
      },
    ),
  );
}
