import * as THREE from "three";

import type { AutoMovieRenderFilmResponseShaders } from "../../scene/lighting/AutoMovieRenderFilmResponseShaders";
import { TONE_CURVES } from "../environment-lighting/TONE_CURVES";
import { SRGB_GLSL } from "../raster-processing/SRGB_GLSL";
import { FILM_LOOK_GLSL } from "./FILM_LOOK_GLSL";

/**
 * The GLSL ES 3.00 sources of the film response stage, documented on
 * {@link AutoMovieRenderFilmResponseShaders}.
 */
export const FILM_RESPONSE_SHADERS: AutoMovieRenderFilmResponseShaders.ISources =
  {
    vertex: /* glsl */ `
precision highp float;
in vec3 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,
    downsample: /* glsl */ `
precision highp float;
uniform sampler2D tSource;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 texel = texture(tSource, vUv);
  outColor = vec4(texel.rgb, texel.a);
}
`,
    blur: /* glsl */ `
precision highp float;
uniform sampler2D tSource;
uniform vec2 uStep;
uniform float uWeights[32];
uniform int uRadius;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 centre = texture(tSource, vUv);
  vec3 sum = uWeights[0] * centre.rgb;
  float alpha = uWeights[0] * centre.a;
  for (int k = 1; k < 32; ++k) {
    if (k > uRadius) break;
    vec2 offset = float(k) * uStep;
    vec4 ahead = texture(tSource, vUv + offset);
    vec4 behind = texture(tSource, vUv - offset);
    sum += uWeights[k] * (ahead.rgb + behind.rgb);
    alpha += uWeights[k] * (ahead.a + behind.a);
  }
  outColor = vec4(sum, alpha);
}
`,
    gather: /* glsl */ `
precision highp float;
uniform sampler2D tSource;
uniform float uWeight;
in vec2 vUv;
out vec4 outColor;
void main() {
  outColor = uWeight * texture(tSource, vUv);
}
`,
    final: /* glsl */ `
precision highp float;
uniform sampler2D tLinear;
uniform sampler2D tDepth;
uniform sampler2D tGlare;
uniform float uGlareStrength;
uniform mat3 uResponse;
uniform int uCurve;
uniform int uGrade;
uniform vec3 uSlope;
uniform vec3 uOffset;
uniform vec3 uPower;
uniform float uSaturation;
uniform int uAlpha;
uniform int uBlock;
uniform int uLinear;
uniform int uDither;
in vec2 vUv;
out vec4 outColor;
${THREE.ShaderChunk.tonemapping_pars_fragment}${FILM_LOOK_GLSL}
${SRGB_GLSL}

void main() {
  // The mean light of the samples of one output pixel.
  ivec2 corner = ivec2(vUv * vec2(textureSize(tLinear, 0))) / uBlock * uBlock;
  vec4 texel = vec4(0.0);
  for (int y = 0; y < uBlock; ++y)
    for (int x = 0; x < uBlock; ++x)
      texel += texelFetch(tLinear, corner + ivec2(x, y), 0);
  texel /= float(uBlock * uBlock);
  vec3 c = texel.rgb;
  float alpha = texel.a;
  if (uGlareStrength > 0.0) {
    vec4 spread = texture(tGlare, vUv);
    c = (1.0 - uGlareStrength) * c + uGlareStrength * spread.rgb;
    alpha = (1.0 - uGlareStrength) * alpha + uGlareStrength * spread.a;
  }
  gl_FragDepth = texture(tDepth, vUv).r;
  if (uLinear == 1) {
    outColor = vec4(c, alpha);
    return;
  }
  // Straight colour for the response's colour steps; alpha passes unchanged.
  alpha = clamp(alpha, 0.0, 1.0);
  if (uAlpha == 1) c = alpha > 0.0 ? c / alpha : vec3(0.0);
  c = uResponse * c;
  // Uncut linear light after exposure, white balance and glare, before any display curve.
  if (uLinear == 2) {
    outColor = vec4(max(c, vec3(0.0)), uAlpha == 1 ? alpha : 1.0);
    return;
  }
  // A look read by stops stands for the curve and the encoding.
  if (uLook != 2) {
${Object.values(TONE_CURVES)
  .map(({ shader }, index: number): string => shader === null ? "" : `    if (uCurve == ${index}) c = ${shader}(c);\n`)
  .join("")}    c = encodeDisplay(clamp(c, 0.0, 1.0));
  }
  if (uLook != 0) c = applyLook(c);
  if (uGrade == 1) {
    vec3 graded = pow(clamp(c * uSlope + uOffset, 0.0, 1.0), uPower);
    float luma = dot(graded, vec3(0.2126, 0.7152, 0.0722));
    c = vec3(luma) + uSaturation * (graded - vec3(luma));
  }
  outColor = uAlpha == 1 ? vec4(c * alpha, alpha) : vec4(c, 1.0);
  // Colour never exceeds the alpha it is associated with.
  if (uDither == 1)
    outColor.rgb = clamp(outColor.rgb + ditherStep(gl_FragCoord.xy) / 255.0, 0.0, outColor.a);
}
`,
    accumulate: /* glsl */ `
precision highp float;
uniform sampler2D tSum;
uniform sampler2D tSample;
uniform int uFirst;
uniform float uScale;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 held = uFirst == 1 ? vec4(0.0) : texture(tSum, vUv);
  vec4 drawn = texture(tSample, vUv);
  vec3 sum = held.rgb;
  outColor = vec4(uScale * (sum + drawn.rgb), uScale * (held.a + drawn.a));
}
`,
  };
