import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IRepeatPool } from "./IRepeatPool";

/** The pool of each renderer that has drawn repeated meshes. */
export const REPEAT_POOLS: ISymbolSlot<
  Pick<THREE.WebGLRenderer, "render">,
  IRepeatPool
> = createSymbolSlot("automovieRepeatPools");
