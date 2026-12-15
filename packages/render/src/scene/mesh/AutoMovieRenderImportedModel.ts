import type { AutoMovieHumanoidBone } from "@automovie/interface";
import type * as THREE from "three";

import { buildImportedModel } from "../../internal/skeletal-pose/buildImportedModel";
import { readImportedHumanoidBones } from "../../internal/skeletal-pose/readImportedHumanoidBones";
import type { IAutoMovieRenderImportedModelOptions } from "./IAutoMovieRenderImportedModelOptions";
import type { IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";

/** Public operations for adopting host-loaded render models. */
export namespace AutoMovieRenderImportedModel {
  /**
   * Wrap an imported runtime object as an {@link IAutoMovieRenderModelObject}. The
   * loader remains with the host application. The viewer receives a root
   * wrapper, normalized humanoid bones, and optional expression/frame hooks so
   * imported assets use the same pose path as generated models.
   */
  export function create(
    options: IAutoMovieRenderImportedModelOptions,
  ): IAutoMovieRenderModelObject {
    return buildImportedModel(options);
  }

  /**
   * Map loaded glTF/VRM nodes onto the normalized bones a compiled proxy owns.
   * Exact VRM names work for the humanoid set; common Blender, Mixamo and Unreal
   * names for major body chains use the supported aliases. The first loaded
   * node wins for each slot so separate clothing skins cannot replace the body
   * rig accidentally.
   */
  export function mapHumanoidBones(
    props: IMapHumanoidBonesProps,
  ): Map<AutoMovieHumanoidBone, THREE.Object3D> {
    return readImportedHumanoidBones(props);
  }

  /** Inputs for mapping imported rig nodes onto requested humanoid slots. */
  export interface IMapHumanoidBonesProps {
    /** Loaded rig root to search recursively. */
    object: THREE.Object3D;
    /** Normalized humanoid slots the consumer needs. */
    slots: readonly AutoMovieHumanoidBone[];
  }
}
