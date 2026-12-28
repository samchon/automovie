import type * as THREE from "three";

import type { IShaderUniformSnapshot } from "./IShaderUniformSnapshot";

/**
 * Process-wide owner of AutoMovie's global Three.js `ShaderChunk` and
 * `ShaderLib` uniform patches.
 *
 * Every patcher records each original chunk string and uniform slot before its
 * first mutation so `restoreThreeShaderPatches` restores Three.js cleanly,
 * including after a partial failure.
 */
export const THREE_SHADER_PATCHES: {
  readonly chunks: Map<keyof typeof THREE.ShaderChunk, string>;
  readonly uniforms: Map<
    Record<string, THREE.IUniform>,
    Map<string, IShaderUniformSnapshot>
  >;
} = {
  chunks: new Map(),
  uniforms: new Map(),
};
