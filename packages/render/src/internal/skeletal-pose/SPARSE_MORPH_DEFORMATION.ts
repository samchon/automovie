import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { applySparseMorphMaterial } from "./applySparseMorphMaterial";
import { bindSparseMorphShadowHook } from "./bindSparseMorphShadowHook";

/** Add the geometry's sparse morph targets at the mesh's live influences. */
export const SPARSE_MORPH_DEFORMATION: IVertexDeformation = {
  install: applySparseMorphMaterial,
  bindShadow: bindSparseMorphShadowHook,
  bounded: false,
};
