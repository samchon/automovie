import type * as THREE from "three";

/** Uniform record bound on materials and readback shaders evaluating CSR sparse morphs. */
export interface ISparseMorphUniforms {
  readonly automovieMorphPosOffsets: THREE.IUniform<THREE.DataArrayTexture>;
  readonly automovieMorphPosEntries: THREE.IUniform<THREE.DataArrayTexture>;
  readonly automovieMorphPosOffsetSize: THREE.IUniform<THREE.Vector2>;
  readonly automovieMorphPosEntrySize: THREE.IUniform<THREE.Vector2>;
  readonly automovieMorphNormOffsets: THREE.IUniform<THREE.DataArrayTexture>;
  readonly automovieMorphNormEntries: THREE.IUniform<THREE.DataArrayTexture>;
  readonly automovieMorphNormOffsetSize: THREE.IUniform<THREE.Vector2>;
  readonly automovieMorphNormEntrySize: THREE.IUniform<THREE.Vector2>;
  readonly automovieMorphHasPos: THREE.IUniform<number>;
  readonly automovieMorphHasNorm: THREE.IUniform<number>;
  /** One when normals name their targets by bit pattern. */
  readonly automovieMorphNormByPattern: THREE.IUniform<number>;
  readonly automovieMorphInfluences: THREE.IUniform<Float32Array>;
  /** Influences of a region with more targets than the uniforms hold. */
  readonly automovieMorphInfluenceTable: THREE.IUniform<THREE.DataArrayTexture>;
  /** Size of the table, zero while the uniforms hold the influences. */
  readonly automovieMorphInfluenceTableSize: THREE.IUniform<THREE.Vector2>;
}
