import * as THREE from "three";

import { patchThreeShaderChunks } from "../shader-program/patchThreeShaderChunks";

/**
 * Let the shaders of three.js draw an even medium along the ray.
 *
 * A linear fog whose near end lies behind the camera is that medium, and the
 * distance is the light lost per metre: `new THREE.Fog(color, -loss)`. No linear
 * fog of a scene states a negative one. The place in front of the camera is
 * interpolated and its length taken in each pixel, since a length is not linear
 * over a large face.
 *
 * Patched chunks are owned by `THREE_SHADER_PATCHES` and restored via
 * `restoreThreeShaderPatches`.
 */
export function installMediumFog(): void {
  const chunks: typeof THREE.ShaderChunk = THREE.ShaderChunk;
  if (chunks.fog_fragment.includes(MARK)) return;
  const edits: [keyof typeof EDITS, string][] = [];
  for (const chunk of Object.keys(EDITS) as (keyof typeof EDITS)[]) {
    const [from, to] = EDITS[chunk];
    if (chunks[chunk].split(from).length !== 2)
      throw new Error(`three.js no longer states "${from}" where the medium of a scene is added.`);
    edits.push([chunk, chunks[chunk].replace(from, to)]);
  }
  patchThreeShaderChunks(edits);
}

/** What marks a chunk that is already changed. */
const MARK: string = "vFogView";

const VARYING: readonly [string, string] = [
  "varying float vFogDepth;",
  "varying float vFogDepth;\n#ifndef FOG_EXP2\n\tvarying vec3 vFogView;\n#endif",
];

/** One statement of each chunk, and what replaces it. */
const EDITS = {
  fog_pars_vertex: VARYING,
  fog_pars_fragment: VARYING,
  fog_vertex: [
    "vFogDepth = - mvPosition.z;",
    "vFogDepth = - mvPosition.z;\n#ifndef FOG_EXP2\n\tvFogView = mvPosition.xyz;\n#endif",
  ],
  fog_fragment: [
    "float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );",
    "float fogFactor = fogNear < 0.0 ? 1.0 - exp( fogNear * length( vFogView ) ) : smoothstep( fogNear, fogFar, vFogDepth );",
  ],
} as const satisfies Partial<Record<keyof typeof THREE.ShaderChunk, readonly [string, string]>>;
