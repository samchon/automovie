import type * as THREE from "three";

import type { IJointedBinding } from "./IJointedBinding";

/** The jointed-body binding belongs to the native root and stays out of its JSON record. */
export const JOINTED_BINDINGS: WeakMap<THREE.Object3D, IJointedBinding> =
  new WeakMap();
