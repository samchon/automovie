import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

/**
 * Instance-owned mutable morph target table backing a reshaped contact or
 * strain projector (#5154).
 *
 * Each target keeps a compact support `Uint32Array` of every vertex that the
 * template or an update has moved, so sparse updates can zero omitted vertices
 * and preserve untouched normal deltas without mutating the shared template.
 * A target is replaced when its support grows.
 */
export interface IContactTargetTable {
  /** Target array passed directly to `prepareMeshContact`. */
  readonly targets: IAutoMovieMeshMorphTarget[];

  /** Map from authored target name to its slot index in `targets`. */
  readonly indexByName: ReadonlyMap<string, number>;

  /** Reusable source-vertex-to-delta-offset table of length `vertexCount`. */
  readonly vertexToOffset: Int32Array;
}
