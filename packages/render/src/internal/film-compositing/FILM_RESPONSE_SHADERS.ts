import * as THREE from "three";

import type { AutoMovieRenderFilmResponseShaders } from "../../scene/lighting/AutoMovieRenderFilmResponseShaders";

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
    final: /* glsl */ `
precision highp float;
uniform sampler2D tLinear;
uniform sampler2D tDepth;
uniform sampler2D tGlare0;
uniform sampler2D tGlare1;
uniform sampler2D tGlare2;
uniform vec3 uGlareWeights;
uniform float uGlareStrength;
uniform mat3 uResponse;
uniform int uCurve;
uniform int uGrade;
uniform vec3 uSlope;
uniform vec3 uOffset;
uniform vec3 uPower;
uniform float uSaturation;
uniform int uAlpha;
in vec2 vUv;
out vec4 outColor;
${THREE.ShaderChunk.tonemapping_pars_fragment}

vec3 encodeSrgb(vec3 c) {
  vec3 low = 12.92 * c;
  vec3 high = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return mix(high, low, vec3(lessThanEqual(c, vec3(0.0031308))));
}

void main() {
  vec4 texel = texture(tLinear, vUv);
  vec3 c = texel.rgb;
  float alpha = texel.a;
  if (uGlareStrength > 0.0) {
    vec4 glare0 = texture(tGlare0, vUv);
    vec4 glare1 = texture(tGlare1, vUv);
    vec4 glare2 = texture(tGlare2, vUv);
    vec3 spread = uGlareWeights.x * glare0.rgb
      + uGlareWeights.y * glare1.rgb
      + uGlareWeights.z * glare2.rgb;
    float spreadAlpha = uGlareWeights.x * glare0.a
      + uGlareWeights.y * glare1.a
      + uGlareWeights.z * glare2.a;
    c = (1.0 - uGlareStrength) * c + uGlareStrength * spread;
    alpha = (1.0 - uGlareStrength) * alpha + uGlareStrength * spreadAlpha;
  }
  // Straight colour for the response's colour steps; alpha passes unchanged.
  alpha = clamp(alpha, 0.0, 1.0);
  if (uAlpha == 1) c = alpha > 0.0 ? c / alpha : vec3(0.0);
  c = uResponse * c;
  if (uCurve == 1) c = ACESFilmicToneMapping(c);
  else if (uCurve == 2) c = AgXToneMapping(c);
  else if (uCurve == 3) c = NeutralToneMapping(c);
  c = encodeSrgb(clamp(c, 0.0, 1.0));
  if (uGrade == 1) {
    vec3 graded = pow(clamp(c * uSlope + uOffset, 0.0, 1.0), uPower);
    float luma = dot(graded, vec3(0.2126, 0.7152, 0.0722));
    c = vec3(luma) + uSaturation * (graded - vec3(luma));
  }
  outColor = uAlpha == 1 ? vec4(c * alpha, alpha) : vec4(c, 1.0);
  gl_FragDepth = texture(tDepth, vUv).r;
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
