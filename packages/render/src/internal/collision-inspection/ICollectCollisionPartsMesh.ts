import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

/** A drawn mesh collected as a part, with the assembly group it belongs to. */
export interface ICollectCollisionPartsMesh {
  mesh: THREE.Mesh;
  path: string;
  group?: IAutoMovieSceneCollision.IGroup;
}
