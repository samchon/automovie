import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledInstanceSet,
} from "@automovie/interface";
import type * as THREE from "three";

/**
 * One chunk's prototype tier meshes and the hysteretic tier selected by its
 * last update.
 */
export interface IInstancePrototypeChunkObject {
  /**
   * Supplied unscaled prototype radius estimate used by projected-size LOD.
   */
  projectionRadius: number;

  /**
   * Visible authored slots assigned to this prototype in the chunk.
   */
  count: number;

  /**
   * Compiled tier policy read by the existing selector.
   */
  lod: IAutoMovieCompiledInstanceSet["lod"];

  /**
   * Chunk-owned meshes toggled in place when the selected tier changes.
   */
  tiers: Map<IAutoMovieCompiledFormationLod["tier"], THREE.InstancedMesh>;

  /**
   * Previous selected tier for hysteresis; null before the first update.
   */
  selected: IAutoMovieCompiledFormationLod["tier"] | null;
}
