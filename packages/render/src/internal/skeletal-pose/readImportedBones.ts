import type { IAutoMovieGltfInspection } from "@automovie/exchange";
import * as THREE from "three";

import type { AutoMovieRenderImportedModel } from "../../scene/mesh/AutoMovieRenderImportedModel";
import { mapImportedBones } from "./mapImportedBones";

/**
 * Map loaded glTF/VRM nodes onto the joints that a rig asks for.
 * Exact normalized joint names match directly; optional `jointOf` supplies
 * caller-provided convention aliases. The first loaded node wins for each slot
 * so separate clothing skins cannot replace the body rig accidentally.
 * Inspected slots bind by file node and read no name.
 *
 * Cost is O(N + S) for N loaded nodes and S requested slots.
 */
export function readImportedBones(
  props: AutoMovieRenderImportedModel.IMapBonesProps,
): Map<string, THREE.Object3D> {
  if (props.inspected === undefined)
    return mapImportedBones(props.object, props.slots, props.jointOf);
  const { joints, nodeOf }: AutoMovieRenderImportedModel.IInspectedBones =
    props.inspected;
  const objects: Map<number, THREE.Object3D> = new Map();
  props.object.traverse((object: THREE.Object3D): void => {
    const node: number | undefined = nodeOf(object);
    if (node !== undefined && objects.has(node) === false)
      objects.set(node, object);
  });
  const requested: Set<string> = new Set(props.slots);
  return new Map(
    joints.flatMap(
      ({ joint, node }: IAutoMovieGltfInspection.IMappedJoint): [
        string,
        THREE.Object3D,
      ][] => {
        const object: THREE.Object3D | undefined = objects.get(node);
        return object !== undefined && requested.has(joint)
          ? [[joint, object]]
          : [];
      },
    ),
  );
}
