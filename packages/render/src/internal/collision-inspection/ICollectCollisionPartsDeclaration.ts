import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";

/** A jointed body declared on a model root. */
export interface ICollectCollisionPartsDeclaration {
  root: THREE.Object3D;
  jointed: AutoMovieRenderCollisionSource.IJointedBody;
}
