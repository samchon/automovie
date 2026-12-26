import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IDrawFault } from "./IDrawFault";

/**
 * A standalone picture leaves its observations on the actual surface or
 * camera, outside the user data copied by Three. The shared lifetime keeps
 * no reference to the old scene, camera or any of the other surfaces.
 */
export const DIRECT_FAULTS: ISymbolSlot<object, {
  readonly drawing: { readonly active: boolean };
  readonly faults: Map<string, IDrawFault>;
}> = createSymbolSlot("directFaults");
