import type { IVertexDeformation } from "./IVertexDeformation";

/** The number each deformation object was given when a pass first met it. */
export const VERTEX_DEFORMATION_IDENTITIES: WeakMap<
  IVertexDeformation,
  number
> = new WeakMap();
