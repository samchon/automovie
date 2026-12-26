import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IVertexDeformation } from "./IVertexDeformation";

/** The number each deformation object was given when a pass first met it. */
export const VERTEX_DEFORMATION_IDENTITIES: ISymbolSlot<
  IVertexDeformation,
  number
> = createSymbolSlot("automovieVertexDeformationIdentities");
