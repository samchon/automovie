import type * as THREE from "three";

import type { IVertexDeformation } from "./IVertexDeformation";
import { VERTEX_DEFORMATIONS } from "./VERTEX_DEFORMATIONS";

/** The deformations bound to an object, in evaluation order; empty for none. */
export function readVertexDeformations(
  object: THREE.Object3D,
): readonly IVertexDeformation[] {
  return VERTEX_DEFORMATIONS.get(object) ?? [];
}
