import type * as THREE from "three";

import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import { SPARSE_MORPH_UNIFORMS } from "./SPARSE_MORPH_UNIFORMS";

/** Read the CSR sparse GPU morph uniform holders bound to `material`, if any. */
export function readSparseMorphUniforms(
  material: THREE.Material,
): ISparseMorphUniforms | undefined {
  return SPARSE_MORPH_UNIFORMS.get(material);
}
