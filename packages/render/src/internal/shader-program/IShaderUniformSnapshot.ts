import type * as THREE from "three";

/** Snapshot of one Three.js `ShaderLib` uniform slot before AutoMovie patched it. */
export interface IShaderUniformSnapshot {
  readonly existed: boolean;
  readonly value: THREE.IUniform | undefined;
}
