import type { IAutoMovieSceneCollision } from "@automovie/interface";
import type * as THREE from "three";

/** A drawn mesh that collides, with the assembly group it belongs to. */
export interface ICollisionSceneMesh {
  readonly mesh: THREE.Mesh;
  /** The unique entity path of the mesh. */
  readonly path: string;
  readonly group?: IAutoMovieSceneCollision.IGroup;
}
