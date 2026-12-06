import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

/** The part groups of one built assembly, by part object. */
export interface ICollectCollisionPartsAssembly {
  groups: ReadonlyMap<THREE.Object3D, IAutoMovieSceneCollision.IGroup>;
}
