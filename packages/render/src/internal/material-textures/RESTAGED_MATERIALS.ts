import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IRestagedMaterial } from "./IRestagedMaterial";

/** The meshes whose material a practical surface cue has replaced. */
export const RESTAGED_MATERIALS: ISymbolSlot<THREE.Mesh, IRestagedMaterial> =
  createSymbolSlot("automovieRestagedMaterials");
