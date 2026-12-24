import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { applySparseMorphMaterial } from "./applySparseMorphMaterial";
import { bindDrawShadowHook } from "./bindDrawShadowHook";

/** Add the geometry's sparse morph targets at the mesh's live influences. */
export const SPARSE_MORPH_DEFORMATION: IVertexDeformation = {
  install: applySparseMorphMaterial,
  bindShadow: bindDrawShadowHook,
  bounded: false,
};
