import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { editShader } from "../shader-program/editShader";
import type { IFilmHaze } from "./IFilmHaze";
import { writeMediumWay } from "./writeMediumWay";

/**
 * Let a surface through which the picture shows take the haze up to itself.
 *
 * The picture behind it is marched already, over its whole way. The surface
 * keeps the share of its light that passes the way to the surface, and the haze
 * before it is put over it again. The march gives the light of the whole way
 * alone, so the part before the surface is taken by the share of light that each
 * lost: that is exact where the media are lit evenly along the ray, and an
 * estimate where a beam crosses only a part of it.
 *
 * A transmissive surface reads the marched picture, so the haze before it is
 * first taken out of what it reads.
 *
 * @param added Whether the surface adds its light to the picture, which then
 *   holds the haze already.
 */
export function createHazePatch(
  media: number,
  added: boolean,
  cells: IFilmHaze.ICells,
): IAutoMovieRenderMaterialShaderPatch {
  const uniforms: IAutoMovieRenderMaterialShaderSource["uniforms"] = cells;
  return {
    key: "automovie-haze",
    revision: `${media}${added ? "+" : ""}`,
    uniforms,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = editShader(shader.fragmentShader, [
        {
          place: "common",
          after: `uniform float automovieHazeOn;
uniform vec2 automovieHazeSize;
uniform sampler2D automovieHazeLight;
${writeMediumWay(media, "automovieHaze")}
float hazePass = 1.0;
vec3 hazeLight = vec3( 0.0 );`,
        },
        {
          place: "main",
          after: `if ( automovieHazeOn > 0.5 ) {
	vec2 hazeUv = gl_FragCoord.xy / automovieHazeSize;
	vec3 hazeFrom = hazeOrigin( hazeUv );
	vec3 hazeWay = hazeWorld( hazeUv, gl_FragCoord.z ) - hazeFrom;
	float hazeMetres = length( hazeWay );
	hazeMeet( hazeFrom, hazeWay / max( hazeMetres, 1e-12 ) );
	hazePass = hazeArriving( hazeMetres );
	vec4 hazeWhole = texture2D( automovieHazeLight, hazeUv );
	hazeLight = hazeWhole.rgb * clamp( ( 1.0 - hazePass ) / max( 1.0 - hazeWhole.a, 1e-6 ), 0.0, 1.0 );
}`,
        },
        {
          place: "transmissionSample",
          optional: true,
          replace: `vec4 hazeSample = textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
		hazeSample.rgb = max( hazeSample.rgb - hazeLight, 0.0 ) / max( hazePass, 1e-4 );
		return hazeSample;`,
        },
        {
          place: "tonemapping_fragment",
          optional: true,
          before: `gl_FragColor.rgb = gl_FragColor.rgb * hazePass${added ? "" : " + hazeLight"};`,
        },
      ]);
    },
  };
}
