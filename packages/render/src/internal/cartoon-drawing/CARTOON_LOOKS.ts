import type * as THREE from "three";

import type { ICartoonLook } from "./ICartoonLook";

/** The cartoon copies of each material, by what they are drawn for. */
export const CARTOON_LOOKS: WeakMap<
  THREE.Material,
  Map<string, ICartoonLook>
> = new WeakMap();
