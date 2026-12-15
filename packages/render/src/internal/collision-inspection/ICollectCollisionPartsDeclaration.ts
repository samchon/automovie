import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";

/** A jointed body declared on a model root. */
export interface ICollectCollisionPartsDeclaration {
  root: THREE.Object3D;
  path: string;
  jointed: AutoMovieRenderCollisionSource.IJointedBody;
}
