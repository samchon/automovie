import type * as THREE from "three";

import type { DrawBinding } from "./DrawBinding";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import { assertSparseMorphFits } from "./assertSparseMorphFits";
import { syncSparseMorphUniforms } from "./syncSparseMorphUniforms";

/** Bind the drawn geometry's morph tables at the mesh's live influences. */
export function createSparseMorphBinding(
  uniforms: ISparseMorphUniforms,
): DrawBinding {
  return (
    renderer: THREE.WebGLRenderer,
    geometry: THREE.BufferGeometry,
    influences: readonly number[] | undefined,
  ): void => {
    assertSparseMorphFits(renderer, geometry);
    syncSparseMorphUniforms(uniforms, geometry, influences);
  };
}
