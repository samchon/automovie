import * as THREE from "three";

import { patchThreeShaderChunks } from "../shader-program/patchThreeShaderChunks";
import { EMPTY_LIGHT_PATTERN_UNIFORMS } from "./EMPTY_LIGHT_PATTERN_UNIFORMS";
import type { ILightPatternStore } from "./ILightPatternStore";
import { LIGHT_PATTERN_SLOTS } from "./LIGHT_PATTERN_SLOTS";
import { writeLightPattern } from "./writeLightPattern";

/**
 * Let the shaders of three.js multiply the light of a point and of a spot by its
 * pattern (`writeLightPattern`), and optionally point the shared shader uniform
 * handles at an owned `store`.
 *
 * The record of such a light has no place for a texture. Its `decay` is always the
 * physical 2 here, so the number of a slot stands above it, in fours. Programs that
 * a host compiled before keep the plain lights. Patched chunks and `ShaderLib`
 * uniforms are owned by `THREE_SHADER_PATCHES` and restored via
 * `restoreThreeShaderPatches`.
 */
export function installLightPatterns(store?: ILightPatternStore): void {
  const source: string = THREE.ShaderChunk.lights_pars_begin;
  if (!source.includes(MARK)) {
    let text: string = source;
    for (const [line, change] of CHANGES) {
      if (text.split(line).length !== 2)
        throw new Error(`three.js no longer states "${line}" where the pattern of a light is read.`);
      text = text.replace(line, (): string => change);
    }
    // UniformsUtils.clone deep-copies arrays of textures and matrices. The
    // WebGL array setters read indexed values and length, so give each material
    // the same live slots through array-like records.
    const maps: { 0: THREE.DataArrayTexture; length: number } = {
      0: EMPTY_LIGHT_PATTERN_UNIFORMS.texture,
      length: 1,
    };
    const places: { [index: number]: THREE.Matrix4; length: number } = {
      length: LIGHT_PATTERN_SLOTS,
    };
    for (let i: number = 0; i < LIGHT_PATTERN_SLOTS; ++i)
      places[i] = EMPTY_LIGHT_PATTERN_UNIFORMS.places[i]!;
    const uniformEdits: [Record<string, THREE.IUniform>, string, THREE.IUniform][] = [];
    for (const { uniforms } of Object.values(THREE.ShaderLib))
      if ("pointLights" in uniforms) {
        uniformEdits.push([uniforms, "automovieLightMaps", { value: maps }]);
        uniformEdits.push([uniforms, "automovieLightPlaces", { value: places }]);
      }
    patchThreeShaderChunks([["lights_pars_begin", text]], uniformEdits);
  }
  if (store !== undefined) {
    const uniforms: Record<string, THREE.IUniform> =
      THREE.ShaderLib.physical.uniforms;
    const maps = uniforms.automovieLightMaps?.value as
      | { 0: THREE.DataArrayTexture; length: number }
      | undefined;
    const places = uniforms.automovieLightPlaces?.value as
      | ({ [index: number]: THREE.Matrix4; length: number })
      | undefined;
    if (maps !== undefined) maps[0] = store.texture;
    if (places !== undefined)
      for (let i: number = 0; i < LIGHT_PATTERN_SLOTS; ++i)
        places[i] = store.places[i]!;
  }
}

/** What marks a chunk that is already changed. */
const MARK: string = "lightPattern";

const FALLOFF: string = "float getSpotAttenuation(";
const POINT: string =
  "light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );";
const SPOT: string =
  "light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );";

/** Lines of the chunk, each with what comes in its place. */
const CHANGES: readonly (readonly [line: string, change: string])[] = [
  [
    FALLOFF,
    `#if NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0
uniform sampler2DArray automovieLightMaps[ 1 ];
uniform mat4 automovieLightPlaces[ ${LIGHT_PATTERN_SLOTS} ];
${writeLightPattern("automovieLightMaps[ 0 ]", "automovieLightPlaces")}
#endif

${FALLOFF}`,
  ],
  [POINT, read(POINT, "pointLight.decay", "- 1.0")],
  [SPOT, read(SPOT, "spotLight.decay", "spotLight.coneCos")],
];

function read(line: string, decay: string, cone: string): string {
  return `${line.replace(decay, `mod( ${decay}, 4.0 )`)}
		light.color *= lightPattern( ${decay}, ${cone}, inverseTransformDirection( - light.direction, viewMatrix ) );`;
}
