import type { IAutoMovieGltfInspection } from "@automovie/exchange";
import type * as THREE from "three";

import { buildImportedModel } from "../../internal/skeletal-pose/buildImportedModel";
import { readImportedBones } from "../../internal/skeletal-pose/readImportedBones";
import type { IAutoMovieRenderImportedModelOptions } from "./IAutoMovieRenderImportedModelOptions";
import type { IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";

/** Public operations for adopting host-loaded render models. */
export namespace AutoMovieRenderImportedModel {
  /**
   * Wrap an imported runtime object as an {@link IAutoMovieRenderModelObject}. The
   * loader remains with the host application. The viewer receives a root
   * wrapper, its bones, and optional expression/frame hooks so
   * imported assets use the same pose path as generated models.
   */
  export function create(
    options: IAutoMovieRenderImportedModelOptions,
  ): IAutoMovieRenderModelObject {
    return buildImportedModel(options);
  }

  /**
   * Map loaded glTF/VRM nodes onto the joints that a rig asks for.
   * Exact normalized joint names match directly; pass `jointOf` to supply
   * convention-specific aliases from the importer, or `inspected` to bind by
   * file node index without reading names. The first loaded node wins for each
   * slot so separate clothing skins cannot replace the body rig accidentally.
   */
  export function mapBones(
    props: IMapBonesProps,
  ): Map<string, THREE.Object3D> {
    return readImportedBones(props);
  }

  /** Inputs for mapping imported rig nodes onto the requested joints. */
  export interface IMapBonesProps {
    /** Loaded rig root to search recursively. */
    object: THREE.Object3D;
    /** Ids of the joints that the consumer needs. */
    slots: readonly string[];
    /**
     * Optional convention-specific alias resolver mapping a loaded node name to
     * a requested slot id when exact name matching does not find one.
     */
    jointOf?: (name: string) => string | undefined;
    /**
     * Slots an inspection of the same file found. They replace names entirely, so
     * the drawn skeleton is the inspected one.
     */
    inspected?: IInspectedBones;
  }

  /** Inspected slots and the way back from a loaded object to its file node. */
  export interface IInspectedBones {
    /**
     * The joints of any body with their file nodes: the entries of a map that
     * `AutoMovieIngestGltf.inspect` found declared, or pairs that the host confirmed.
     */
    joints: readonly IAutoMovieGltfInspection.IMappedJoint[];
    /**
     * Returns a loaded object's glTF node index. Three.js `GLTFLoader` keeps it
     * as `gltf.parser.associations.get(object)?.nodes`.
     */
    nodeOf: (object: THREE.Object3D) => number | undefined;
  }
}
