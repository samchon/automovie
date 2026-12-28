import * as THREE from "three";

import type { IShaderUniformSnapshot } from "./IShaderUniformSnapshot";
import { THREE_SHADER_PATCHES } from "./THREE_SHADER_PATCHES";

/**
 * Atomically apply Three.js global `ShaderChunk` and `ShaderLib` uniform edits
 * under the process-wide `THREE_SHADER_PATCHES` owner.
 *
 * Records the pristine original value of every touched chunk or uniform on its
 * first edit so `restoreThreeShaderPatches` can restore Three.js completely. If
 * any edit throws, every mutation made in this call is rolled back before
 * rethrowing.
 */
export function patchThreeShaderChunks(
  chunkEdits: readonly (readonly [keyof typeof THREE.ShaderChunk, string])[],
  uniformEdits: readonly (readonly [
    Record<string, THREE.IUniform>,
    string,
    THREE.IUniform,
  ])[] = [],
): void {
  const appliedChunks: [keyof typeof THREE.ShaderChunk, string, boolean][] = [];
  const appliedUniforms: [
    Record<string, THREE.IUniform>,
    string,
    IShaderUniformSnapshot,
    boolean,
  ][] = [];
  try {
    for (const [name, source] of chunkEdits) {
      const prior: string = THREE.ShaderChunk[name];
      const first: boolean = !THREE_SHADER_PATCHES.chunks.has(name);
      THREE.ShaderChunk[name] = source;
      if (first) THREE_SHADER_PATCHES.chunks.set(name, prior);
      appliedChunks.push([name, prior, first]);
    }
    for (const [table, key, uniform] of uniformEdits) {
      const snapshot: IShaderUniformSnapshot = {
        existed: key in table,
        value: table[key],
      };
      let tableMap: Map<string, IShaderUniformSnapshot> | undefined =
        THREE_SHADER_PATCHES.uniforms.get(table);
      const first: boolean = tableMap === undefined || !tableMap.has(key);
      table[key] = uniform;
      if (tableMap === undefined) {
        tableMap = new Map();
        THREE_SHADER_PATCHES.uniforms.set(table, tableMap);
      }
      if (first) tableMap.set(key, snapshot);
      appliedUniforms.push([table, key, snapshot, first]);
    }
  } catch (error) {
    for (let i: number = appliedUniforms.length - 1; i >= 0; --i) {
      const [table, key, snapshot, first] = appliedUniforms[i]!;
      if (snapshot.existed) table[key] = snapshot.value!;
      else delete table[key];
      if (first) {
        const tableMap: Map<string, IShaderUniformSnapshot> | undefined =
          THREE_SHADER_PATCHES.uniforms.get(table);
        tableMap?.delete(key);
        if (tableMap !== undefined && tableMap.size === 0)
          THREE_SHADER_PATCHES.uniforms.delete(table);
      }
    }
    for (let i: number = appliedChunks.length - 1; i >= 0; --i) {
      const [name, prior, first] = appliedChunks[i]!;
      THREE.ShaderChunk[name] = prior;
      if (first) THREE_SHADER_PATCHES.chunks.delete(name);
    }
    throw error;
  }
}
