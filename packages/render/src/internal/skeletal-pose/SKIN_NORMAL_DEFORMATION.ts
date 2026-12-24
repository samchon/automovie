import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { applySkinNormal } from "./applySkinNormal";
import { bindDrawShadowHook } from "./bindDrawShadowHook";

/** Turn the normals with the posed surface, with either skinning method. */
export const SKIN_NORMAL_DEFORMATION: IVertexDeformation = {
  install: applySkinNormal,
  bindShadow: bindDrawShadowHook,
  bounded: false,
};
