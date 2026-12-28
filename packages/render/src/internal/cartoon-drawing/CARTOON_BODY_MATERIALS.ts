import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";

/** The depth and body materials made for each source material, by deformation. */
export const CARTOON_BODY_MATERIALS: ISymbolSlot<
  THREE.Material,
  {
    readonly materials: Map<string, THREE.ShaderMaterial>;
    readonly deformationIds: Map<IVertexDeformation, number>;
  }
> = createSymbolSlot("automovieCartoonBodyMaterials");
