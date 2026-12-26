import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** The depth and body materials made for each source material, by deformation. */
export const CARTOON_BODY_MATERIALS: ISymbolSlot<
  THREE.Material,
  Map<string, THREE.ShaderMaterial>
> = createSymbolSlot("automovieCartoonBodyMaterials");
