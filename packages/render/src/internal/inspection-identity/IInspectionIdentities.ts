import type * as THREE from "three";

/** The identity paths of one scene. */
export interface IInspectionIdentities {
  /** The identity path of every object at or beneath the root. */
  objects: Map<THREE.Object3D, string>;

  /**
   * The identity path of the first object at each inspection path, kept only
   * where the two differ.
   */
  aliases: Map<string, string>;
}
