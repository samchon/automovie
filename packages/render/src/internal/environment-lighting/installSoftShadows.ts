import * as THREE from "three";

import { patchThreeShaderChunks } from "../shader-program/patchThreeShaderChunks";
import { FILM_SAMPLE_UNIFORM } from "./FILM_SAMPLE_UNIFORM";
import { SOFT_SHADOW_GLSL } from "./SOFT_SHADOW_GLSL";

/** The setting of `SOFT_SHADOW_GLSL.view` before each kind of light is read. */
const VIEWS: Readonly<Record<string, (shadow: string) => string>> = {
  sun: (): string =>
    "softSunX = dFdx( vSunShadowWorldPosition.xyz ); softSunY = dFdy( vSunShadowWorldPosition.xyz );",
  directional: (shadow: string): string =>
    `softFlat( directionalShadowMatrix[ i ], vDirectionalShadowCoord[ i ], ${shadow}.shadowRadius );`,
  spot: (shadow: string): string =>
    `softFlat( spotLightMatrix[ i ], vSpotLightCoord[ i ], ${shadow}.shadowRadius );`,
  point: (): string =>
    "softNormal = cross( dFdx( vPointShadowCoord[ i ].xyz ), dFdy( vPointShadowCoord[ i ].xyz ) );",
};

/** One read of a light's map in a loop over the lights of its kind. */
const READ: RegExp =
  /^([ \t]*)(?=(?:directLight\.color|shadow) \*= .*?get(?:Sun|Point)?Shadow\( (\w+)ShadowMap\[ i \], (\w+))/gmu;

/**
 * Places of the chunk that declares the reads, and what comes there. The bundle
 * of three.js has the chunk without its comments.
 */
const CHANGES: readonly (readonly [place: RegExp, change: string])[] = [
  // The noise and the spiral of the comparing filter serve this one too.
  [/#if defined\( SHADOWMAP_TYPE_PCF \)(?=\s+(?:\/\/[^\n]*\s+)?float interleavedGradientNoise)/u, "#if ! defined( SHADOWMAP_TYPE_VSM )"],
  [/(?=\t#if defined\( SHADOWMAP_TYPE_PCF \)\s+float getShadow\()/u, SOFT_SHADOW_GLSL.view],
  [/(?<=#else[^\n]*\n)\s*float getShadow\( sampler2D [\s\S]*?(?=\n\t#endif\s+#if NUM_SUN_LIGHT_SHADOWS > 0\s+float getSunShadow)/u, SOFT_SHADOW_GLSL.flat],
  [/(?=float cascadeShadow = getShadow\()/u, "\n#ifdef SHADOWMAP_TYPE_BASIC\nsoftSun( sunShadowMatrix[ cascadeOffset + i ], sunLightShadow.shadowRadius );\n#endif\n"],
  [/(?<=#elif defined\( SHADOWMAP_TYPE_BASIC \)\n)\s+float getPointShadow\([\s\S]*?(?=\n\t#endif)/u, SOFT_SHADOW_GLSL.cube],
];

/**
 * Let the shaders of three.js read its plain depth maps by the size of each
 * light's source (`SOFT_SHADOW_GLSL`).
 *
 * The plain type of three.js draws a map for every kind of light, and its own
 * read, one hard comparison, is in no use here. Programs that a host compiled
 * with that type before keep it. Patched chunks and `ShaderLib` uniforms are
 * owned by `THREE_SHADER_PATCHES` and restored via `restoreThreeShaderPatches`.
 */
export function installSoftShadows(): void {
  const chunks: Record<string, string> = THREE.ShaderChunk;
  const pars: string = chunks.shadowmap_pars_fragment!;
  if (pars.includes(MARK)) return;
  const reads: [name: "lights_fragment_begin" | "shadowmask_pars_fragment", text: string][] = (
    ["lights_fragment_begin", "shadowmask_pars_fragment"] as const
  ).map((name): ["lights_fragment_begin" | "shadowmask_pars_fragment", string] => {
    let count: number = 0;
    const text: string = chunks[name]!.replace(
      READ,
      (_: string, indent: string, kind: string, shadow: string): string => {
        ++count;
        return `#ifdef SHADOWMAP_TYPE_BASIC\n${indent}${VIEWS[kind]!(shadow)}\n#endif\n${indent}`;
      },
    );
    if (count !== Object.keys(VIEWS).length)
      throw new Error(`three.js reads ${count} kinds of shadow map in ${name}, not ${Object.keys(VIEWS).length}.`);
    return [name, text];
  });
  const patchedPars: string = CHANGES.reduce(
    (text: string, [place, change]: readonly [RegExp, string]): string => {
      if (!place.test(text))
        throw new Error(`three.js no longer reads its shadow maps as ${String(place)} expects.`);
      return text.replace(place, (): string => change);
    },
    pars,
  );
  const uniformEdits: [Record<string, THREE.IUniform>, string, THREE.IUniform][] = [];
  for (const { uniforms } of Object.values(THREE.ShaderLib))
    if ("directionalShadowMatrix" in uniforms)
      uniformEdits.push([uniforms, "automovieFilmSample", FILM_SAMPLE_UNIFORM]);
  patchThreeShaderChunks(
    [["shadowmap_pars_fragment", patchedPars], ...reads],
    uniformEdits,
  );
}

/** What marks a chunk that is already changed. */
const MARK: string = "softView";
