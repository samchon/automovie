import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

/**
 * Instance-owned mutable morph target table backing a reshaped contact or
 * strain projector (#5154).
 *
 * Each target keeps a fixed compact support `Uint32Array` containing the union
 * of template nonzero position and normal vertices so sparse updates can zero
 * omitted vertices and preserve untouched normal deltas without changing array
 * lengths or mutating the shared template.
 */
export interface IContactTargetTable {
  /** Target array passed directly to `prepareMeshContact`. */
  readonly targets: IAutoMovieMeshMorphTarget[];

  /** Map from authored target name to its slot index in `targets`. */
  readonly indexByName: ReadonlyMap<string, number>;

  /** Reusable source-vertex-to-delta-offset table of length `vertexCount`. */
  readonly vertexToOffset: Int32Array;
}
