import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IVertexDeformation } from "./IVertexDeformation";

/**
 * The deformations bound to each mesh, in the order they are evaluated.
 *
 * They are kept outside `userData`, because three.js copies that through JSON
 * and would strip the functions.
 */
export const VERTEX_DEFORMATIONS: ISymbolSlot<
  THREE.Object3D,
  readonly IVertexDeformation[]
> = createSymbolSlot("automovieVertexDeformations");
