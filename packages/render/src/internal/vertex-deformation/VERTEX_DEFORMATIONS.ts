import type * as THREE from "three";

import type { IVertexDeformation } from "./IVertexDeformation";

/**
 * The deformations bound to each mesh, in the order they are evaluated.
 *
 * They are kept outside `userData`, because three.js copies that through JSON
 * and would strip the functions.
 */
export const VERTEX_DEFORMATIONS: WeakMap<
  THREE.Object3D,
  readonly IVertexDeformation[]
> = new WeakMap();
