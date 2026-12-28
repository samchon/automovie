import * as THREE from "three";

import { patchThreeShaderChunks } from "../shader-program/patchThreeShaderChunks";
import { SUN_SHADOW_PARTS } from "./SUN_SHADOW_PARTS";

/**
 * Let the shaders of three.js read {@link SUN_SHADOW_PARTS} maps of a sun.
 *
 * Its chunk fixes the count to the two maps of its own example, and no define of
 * a material reaches it. A lone `SunLight` of that example still draws right,
 * since a part whose range is empty is never read. Patched chunks are owned by
 * `THREE_SHADER_PATCHES` and restored via `restoreThreeShaderPatches`.
 */
export function installSunShadowParts(): void {
  const source: string = THREE.ShaderChunk[CHUNK];
  if (!COUNT.test(source))
    throw new Error("three.js states no count of sun shadow maps to raise.");
  const target: string = `#define SUN_LIGHT_CASCADES ${SUN_SHADOW_PARTS}`;
  if (source.includes(target)) return;
  patchThreeShaderChunks([[CHUNK, source.replace(COUNT, target)]]);
}
const CHUNK = "shadowmap_pars_fragment" as const;

const COUNT: RegExp = /#define SUN_LIGHT_CASCADES \d+/u;
