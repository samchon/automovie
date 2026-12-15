import type { AutoMovieHumanoidBone } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderImportedModel } from "../../scene/mesh/AutoMovieRenderImportedModel";
import { mapImportedHumanoidBones } from "./mapImportedHumanoidBones";

/**
 * Map loaded glTF/VRM nodes onto the normalized bones a compiled proxy owns.
 * Exact VRM names work for the humanoid set; common Blender, Mixamo and Unreal
 * names for major body chains use the supported aliases. The first loaded
 * node wins for each slot so separate clothing skins cannot replace the body
 * rig accidentally.
 */
export function readImportedHumanoidBones(
  props: AutoMovieRenderImportedModel.IMapHumanoidBonesProps,
): Map<AutoMovieHumanoidBone, THREE.Object3D> {
  return mapImportedHumanoidBones(props.object, props.slots);
}
