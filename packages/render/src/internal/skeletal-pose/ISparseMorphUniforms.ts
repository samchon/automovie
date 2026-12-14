import type * as THREE from "three";

/** Uniform record bound on materials and readback shaders evaluating CSR sparse morphs. */
export interface ISparseMorphUniforms {
  readonly automovieMorphPosOffsets: THREE.IUniform<THREE.DataTexture>;
  readonly automovieMorphPosEntries: THREE.IUniform<THREE.DataTexture>;
  readonly automovieMorphPosOffsetSize: THREE.IUniform<THREE.Vector2>;
  readonly automovieMorphPosEntrySize: THREE.IUniform<THREE.Vector2>;
  readonly automovieMorphNormOffsets: THREE.IUniform<THREE.DataTexture>;
  readonly automovieMorphNormEntries: THREE.IUniform<THREE.DataTexture>;
  readonly automovieMorphNormOffsetSize: THREE.IUniform<THREE.Vector2>;
  readonly automovieMorphNormEntrySize: THREE.IUniform<THREE.Vector2>;
  readonly automovieMorphHasPos: THREE.IUniform<number>;
  readonly automovieMorphHasNorm: THREE.IUniform<number>;
  readonly automovieMorphInfluences: THREE.IUniform<Float32Array>;
}
