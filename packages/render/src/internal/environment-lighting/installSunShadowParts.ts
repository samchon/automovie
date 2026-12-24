import * as THREE from "three";

import { SUN_SHADOW_PARTS } from "./SUN_SHADOW_PARTS";

const CHUNK: "shadowmap_pars_fragment" = "shadowmap_pars_fragment";
const COUNT: RegExp = /#define SUN_LIGHT_CASCADES \d+/u;

/**
 * Let the shaders of three.js read {@link SUN_SHADOW_PARTS} maps of a sun.
 *
 * Its chunk fixes the count to the two maps of its own example, and no define of
 * a material reaches it. A lone `SunLight` of that example still draws right,
 * since a part whose range is empty is never read.
 */
export function installSunShadowParts(): void {
  const source: string = THREE.ShaderChunk[CHUNK];
  if (!COUNT.test(source))
    throw new Error("three.js states no count of sun shadow maps to raise.");
  THREE.ShaderChunk[CHUNK] = source.replace(COUNT, `#define SUN_LIGHT_CASCADES ${SUN_SHADOW_PARTS}`);
}
