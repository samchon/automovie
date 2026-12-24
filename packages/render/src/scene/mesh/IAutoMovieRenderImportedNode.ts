import type { IAutoMovieTransform } from "@automovie/interface";
import type * as THREE from "three";

/** One node of an imported model, as a declaration can name it. */
export interface IAutoMovieRenderImportedNode {
  /** The node's object; the model's `parts` holds it under the same path. */
  readonly object: THREE.Object3D;

  /** Path of the node that holds it, or null at the root of the import. */
  readonly parent: string | null;

  /** The node's index in its file, or null when the host did not say it. */
  readonly index: number | null;

  /** Placement in its parent as the file states it. */
  readonly rest: IAutoMovieTransform;

  /**
   * Names of the materials of the node's mesh, one for each slot and empty text
   * for an unnamed one, or null for a node without a mesh.
   */
  readonly materials: readonly string[] | null;
}
