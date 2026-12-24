import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { applySkinRest } from "./applySkinRest";
import { bindDrawShadowHook } from "./bindDrawShadowHook";

/** Blend the influences beyond four in a vertex, with either skinning method. */
export const SKIN_REST_DEFORMATION: IVertexDeformation = {
  install: applySkinRest,
  bindShadow: bindDrawShadowHook,
  bounded: false,
};
