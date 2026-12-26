import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { ICartoonIllustration } from "./ICartoonIllustration";

/**
 * The material owns its prepared illustration and borrows its image from
 * the shot. Three serializes userData on clone, which would lose the texture.
 */
export const CARTOON_ILLUSTRATIONS: ISymbolSlot<
  THREE.Material,
  ICartoonIllustration
> = createSymbolSlot("automovieCartoonIllustration");
