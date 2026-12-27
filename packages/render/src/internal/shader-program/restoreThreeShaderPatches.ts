import * as THREE from "three";

import { THREE_SHADER_PATCHES } from "./THREE_SHADER_PATCHES";

/**
 * Restore every global Three.js `ShaderChunk` string and `ShaderLib` uniform
 * slot modified through `patchThreeShaderChunks` back to its pristine original
 * state. Idempotent: repeated calls with no active patches are a no-op.
 */
export function restoreThreeShaderPatches(): void {
  for (const [name, original] of THREE_SHADER_PATCHES.chunks)
    THREE.ShaderChunk[name] = original;
  THREE_SHADER_PATCHES.chunks.clear();

  for (const [table, entries] of THREE_SHADER_PATCHES.uniforms) {
    for (const [key, snapshot] of entries) {
      if (snapshot.existed) table[key] = snapshot.value!;
      else delete table[key];
    }
  }
  THREE_SHADER_PATCHES.uniforms.clear();
}
