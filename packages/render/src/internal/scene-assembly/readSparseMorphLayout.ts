import type * as THREE from "three";

import type { ISparseMorphLayout } from "./ISparseMorphLayout";

/** Read the sparse GPU morph layout owned by a geometry, if any. */
export function readSparseMorphLayout(
  geometry: THREE.BufferGeometry,
): ISparseMorphLayout | undefined {
  return geometry.userData.automovieMorphLayout as
    | ISparseMorphLayout
    | undefined;
}
