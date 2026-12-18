import type {
  AutoMovieHumanoidBone,
  IAutoMovieImportedHumanoidBone,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderImportedModel } from "../../scene/mesh/AutoMovieRenderImportedModel";
import { mapImportedHumanoidBones } from "./mapImportedHumanoidBones";

/**
 * Map loaded glTF/VRM nodes onto the normalized bones a compiled proxy owns.
 * Exact VRM names work for the humanoid set; common Blender, Mixamo and Unreal
 * names for major body chains use the supported aliases. The first loaded
 * node wins for each slot so separate clothing skins cannot replace the body
 * rig accidentally. Inspected slots bind by file node and read no name.
 */
export function readImportedHumanoidBones(
  props: AutoMovieRenderImportedModel.IMapHumanoidBonesProps,
): Map<AutoMovieHumanoidBone, THREE.Object3D> {
  if (props.inspected === undefined)
    return mapImportedHumanoidBones(props.object, props.slots);
  const { bones, nodeOf }: AutoMovieRenderImportedModel.IInspectedBones =
    props.inspected;
  const objects: Map<number, THREE.Object3D> = new Map();
  props.object.traverse((object: THREE.Object3D): void => {
    const node: number | undefined = nodeOf(object);
    if (node !== undefined && objects.has(node) === false)
      objects.set(node, object);
  });
  const requested: Set<AutoMovieHumanoidBone> = new Set(props.slots);
  return new Map(
    bones.flatMap(
      ({
        bone,
        node,
      }: Pick<IAutoMovieImportedHumanoidBone, "bone" | "node">): [
        AutoMovieHumanoidBone,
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
