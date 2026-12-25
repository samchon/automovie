import * as THREE from "three";

import { LIGHT_PATTERNS } from "./LIGHT_PATTERNS";
import { writeLightPattern } from "./writeLightPattern";

/**
 * Let the shaders of three.js multiply the light of a point and of a spot by its
 * pattern (`writeLightPattern`).
 *
 * The record of such a light has no place for a texture. Its `decay` is always the
 * physical 2 here, so the number of a slot stands above it, in fours. Programs that
 * a host compiled before keep the plain lights.
 */
export function installLightPatterns(): void {
  const source: string = THREE.ShaderChunk.lights_pars_begin;
  if (source.includes(MARK)) return;
  let text: string = source;
  for (const [line, change] of CHANGES) {
    if (text.split(line).length !== 2)
      throw new Error(`three.js no longer states "${line}" where the pattern of a light is read.`);
    text = text.replace(line, (): string => change);
  }
  THREE.ShaderChunk.lights_pars_begin = text;
  // UniformsUtils.clone deep-copies arrays of textures and matrices. The
  // WebGL array setters read indexed values and length, so give each material
  // the same live slots through array-like records.
  const maps: ArrayLike<THREE.DataArrayTexture> = { 0: LIGHT_PATTERNS.texture, length: 1 };
  const places: ArrayLike<THREE.Matrix4> = {
    ...LIGHT_PATTERNS.places,
    length: LIGHT_PATTERNS.places.length,
  };
  for (const { uniforms } of Object.values(THREE.ShaderLib))
    if ("pointLights" in uniforms) {
      uniforms.automovieLightMaps = { value: maps };
      uniforms.automovieLightPlaces = { value: places };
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
uniform mat4 automovieLightPlaces[ ${LIGHT_PATTERNS.places.length} ];
${writeLightPattern("automovieLightMaps[ 0 ]", "automovieLightPlaces")}
#endif

${FALLOFF}`,
  ],
  [POINT, read(POINT, "pointLight.decay", "PI")],
  [SPOT, read(SPOT, "spotLight.decay", "acos( spotLight.coneCos )")],
];

function read(line: string, decay: string, reach: string): string {
  return `${line.replace(decay, `mod( ${decay}, 4.0 )`)}
		light.color *= lightPattern( ${decay}, ${reach}, inverseTransformDirection( - light.direction, viewMatrix ) );`;
}
