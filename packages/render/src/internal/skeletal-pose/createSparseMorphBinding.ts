import type * as THREE from "three";

import type { DrawBinding } from "./DrawBinding";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import { syncSparseMorphUniforms } from "./syncSparseMorphUniforms";

/** Bind the drawn geometry's morph tables at the mesh's live influences. */
export function createSparseMorphBinding(
  uniforms: ISparseMorphUniforms,
): DrawBinding {
  return (
    _renderer: THREE.WebGLRenderer,
    geometry: THREE.BufferGeometry,
    influences: readonly number[] | undefined,
  ): void => {
    syncSparseMorphUniforms(uniforms, geometry, influences);
  };
}
