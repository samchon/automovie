import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { ICartoonLook } from "./ICartoonLook";

/** The cartoon copies of each material, by what they are drawn for. */
export const CARTOON_LOOKS: ISymbolSlot<
  THREE.Material,
  Map<string, ICartoonLook>
> = createSymbolSlot("automovieCartoonLooks");
