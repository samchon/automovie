import type { IMediumLight } from "./IMediumLight";
import { MEDIUM_SHADOWS } from "./MEDIUM_SHADOWS";

/**
 * The GLSL ES 3.00 fragment program that marches `media` participating media
 * over the linear beauty target, written for one list of light kinds and shadow
 * kinds.
 *
 * GLSL ES 3.00 indexes sampler arrays only with constant expressions, so each
 * light gets its own uniforms, suffixed by its index, and its own unrolled
 * term; the stage caches one program per light signature.
 *
 * Each pixel's view ray runs from the eye (or, for an orthographic camera, the
 * near plane) to the surface the depth target holds, or to the far plane where
 * no surface was drawn. Single scattering (Max 1995):
 *
 * - The surface keeps `T = exp(−τ)` of its radiance, with `τ` the sum over the
 *   media of `σt` along the ray up to it;
 * - Each light adds, for each medium, the integral over the ray of
 *   `T(s) × σs(s) × p(θ) × E`, with `E` the light's illuminance on a surface facing it, as
 *   `meterIlluminance` computes it, `p` the Henyey-Greenstein phase function
 *   and `θ` the scattering angle between the light's direction of travel and
 *   the direction toward the camera; a shadow-casting light is tested against
 *   its shadow map at each place.
 *
 * A medium with a place holds `1 − r²` of its coefficients inside the unit
 * sphere of its own frame. Along a ray that share is a parabola about the
 * closest place to the centre, so its sum along the ray is exact and no sample
 * is spent on how far light still passes.
 *
 * Each light is sampled for itself, for each medium, and only where its record
 * lets it reach and the medium is.
 * Light from a place is sampled at equal angles about it, so the samples stand
 * as `1 / d²` does (Kulla and Fajardo 2012). Light that falls alike everywhere
 * is sampled by the share `exp(−σt × s)` of it that arrives through a medium
 * that fills the scene, and evenly over a medium with a place. The samples of
 * one estimate stand for equal parts of that range.
 *
 * A light without a shadow varies smoothly over its range: it is sampled in the
 * middle of each part, 4 parts doubled until two estimates differ by less than
 * 1/255 of the pixel's own linear light, at most 64. A shadow's edge can hide
 * between few samples, so a shadowed light always takes 64, each shifted within
 * its part by a fixed fraction from the 4 × 4 ordered-dither matrix of Bayer
 * (1973) and by `uShift`, the accumulation sample's golden-ratio offset.
 *
 * A panel's `E` faces its centre and is not clipped to a horizon, since a plane
 * facing the panel's centre sees all of it unless it stands within the panel's
 * own extent.
 *
 * The linear colour is associated with its alpha `a`. With `T` the
 * ray's transmittance and `L` its in-scattered light, the medium is a layer
 * in front of the picture whose associated colour is `L` and whose alpha is `1
 * − T`, the opacity of an emitting and absorbing segment (Max 1995), put over
 * the picture by Porter and Duff's `over` (1984, "Compositing Digital Images",
 * SIGGRAPH). That gives colour `T × colour + L` and alpha `1 − T × (1 − a)`, so
 * in linear light compositing a transparent picture over any backdrop equals
 * the opaque picture of that backdrop, and an opaque picture keeps alpha 1.
 * With `uMatte` one, for the graphics plate, whose alpha is its graphics'
 * coverage by contract, the medium dims and lights only what the picture
 * covers: colour `T × colour + a × L` and alpha `a`, which at full coverage
 * equals the beauty pass's pixel.
 *
 * @reference C. Kulla, M. Fajardo, "Importance Sampling Techniques for Path Tracing in Participating Media", Computer Graphics Forum 31(4), 2012
 * @reference B. E. Bayer, "An optimum method for two-level rendition of continuous-tone pictures", IEEE International Conference on Communications, 1973
 */
export function buildMediumShader(
  lights: readonly Pick<
    IMediumLight,
    "kind" | "shadow"
  >[],
  media: number,
): string {
  const functions: Set<string> = new Set();
  const declarations: string[] = [];
  const marches: string[] = [];
  const terms: string[] = [];
  lights.forEach((
    { kind, shadow }: Pick<IMediumLight, "kind" | "shadow">,
    i: number,
  ): void => {
    function own(text: string): string {
      return text.replaceAll("#", String(i));
    }
    for (const text of kind.medium.functions) functions.add(text);
    declarations.push(own(kind.medium.uniforms));
    if (shadow !== null) {
      const { sampler, uniforms, visible } = MEDIUM_SHADOWS[shadow.kind];
      declarations.push(own(
        `uniform float uBias#;\nuniform ${sampler} uShadow#;\n${uniforms(shadow.views.length)}\nfloat shadow#(vec3 x) {\n  ${visible(shadow.views.length)}\n}`,
      ));
    }
    const { reach, source, statements } = kind.medium;
    // `share` runs over [0, 1); `weight` is the metres of ray that one sample
    // stands for.
    const place: string = source === null
      ? `float opacity = 1.0 - exp(-uExtinction[k] * (far - near));
      bool even = uPlaced[k] == 1 || uExtinction[k] * (far - near) < 1e-3;
      float s = near + (even ? share * (far - near) : -log(1.0 - share * opacity) / uExtinction[k]);
      float weight = even ? far - near : opacity / (uExtinction[k] * (1.0 - share * opacity));`
      : `float slope = tan(mix(from, to, share));
      float s = clamp(foot + spread * slope, near, far);
      float weight = (to - from) * spread * (1.0 + slope * slope);`;
    marches.push(own(`vec3 scatter#(int k, vec3 origin, vec3 ray, float dist, float jitter, float behind) {
  float near = uPlaced[k] == 1 ? max(0.0, crossing[k].x - crossing[k].y) : 0.0;
  float far = uPlaced[k] == 1 ? min(dist, crossing[k].x + crossing[k].y) : dist;
  if (far <= near) return vec3(0.0);
  ${reach}
  if (far <= near) return vec3(0.0);
  ${source === null ? "" : `vec3 centre = ${source.centre} - origin;
  float foot = dot(centre, ray);
  float spread = max(length(centre - foot * ray), ${source.spread});
  float from = atan((near - foot) / spread);
  float to = atan((far - foot) / spread);`}
  vec3 mean = vec3(0.0);
  for (int count = ${shadow === null ? 4 : 64}; count <= 64; count *= 2) {
    vec3 last = mean;
    vec3 light = vec3(0.0);
    for (int n = 0; n < count; ++n) {
      float share = (float(n) + ${shadow === null ? "0.5" : "jitter"}) / float(count);
      ${place}
      vec3 x = origin + ray * s;
      ${statements}
      float visible = ${shadow === null ? "1.0" : "shadow#(x)"};
      light += visible * phase(uAnisotropy[k], dot(-toward, -ray)) * weight * density(k, s) * arriving(s) * e;
    }
    mean = uScattering[k] * light / float(count);
    if (count > 4 && peak(abs(mean - last)) * 255.0 <= behind + peak(mean)) break;
  }
  return mean;
}`));
    terms.push(`    inscatter += scatter${i}(k, origin, ray, dist, jitter, peak(surface));`);
  });
  return /* glsl */ `
precision highp float;
precision highp sampler2DShadow;
precision highp samplerCubeShadow;
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform mat4 uProjectionInverse;
uniform mat4 uCameraWorld;
uniform vec3 uEye;
uniform int uOrthographic;
uniform float uScattering[${media}];
uniform float uExtinction[${media}];
uniform float uAnisotropy[${media}];
uniform int uPlaced[${media}];
uniform mat4 uToPlace[${media}];
uniform float uShift;
uniform int uMatte;
${declarations.join("\n")}
in vec2 vUv;
out vec4 outColor;

const float PI = 3.141592653589793;
const int MEDIA = ${media};
const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);

// Of the pixel's ray through each placed medium: the metres to the closest place
// to its centre, half the metres inside, the density there and its fall per
// square metre.
vec4 crossing[MEDIA];

void meet(vec3 origin, vec3 ray) {
  for (int k = 0; k < MEDIA; ++k) {
    vec3 start = (uToPlace[k] * vec4(origin, 1.0)).xyz;
    vec3 way = mat3(uToPlace[k]) * ray;
    float fall = max(dot(way, way), 1e-24);
    float foot = -dot(start, way) / fall;
    vec3 closest = start + foot * way;
    float core = 1.0 - dot(closest, closest);
    crossing[k] = vec4(foot, sqrt(max(core, 0.0) / fall), core, fall);
  }
}

// Share of the medium's coefficients at a place of the ray.
float density(int k, float s) {
  float off = s - crossing[k].x;
  return uPlaced[k] == 1 ? max(crossing[k].z - crossing[k].w * off * off, 0.0) : 1.0;
}

// Share of light that passes the first metres of the ray.
float arriving(float s) {
  float depth = 0.0;
  for (int k = 0; k < MEDIA; ++k) {
    vec4 c = crossing[k];
    float from = clamp(-c.x, -c.y, c.y);
    float to = clamp(s - c.x, -c.y, c.y);
    depth += uExtinction[k] * (uPlaced[k] == 1
      ? c.z * (to - from) - c.w * (to * to * to - from * from * from) / 3.0
      : s);
  }
  return exp(-depth);
}

float phase(float g, float cosTheta) {
  float denominator = 1.0 + g * g - 2.0 * g * cosTheta;
  return (1.0 - g * g) / (4.0 * PI * denominator * sqrt(denominator));
}

float peak(vec3 c) {
  return max(max(c.r, c.g), c.b);
}

${[...functions, ...marches].join("\n\n")}

vec3 world(vec2 uv, float depth) {
  vec4 view = uProjectionInverse * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  return (uCameraWorld * vec4(view.xyz / view.w, 1.0)).xyz;
}

void main() {
  float depth = texture(tDepth, vUv).r;
  vec3 end = world(vUv, min(depth, 1.0));
  vec3 origin = uOrthographic == 1 ? world(vUv, 0.0) : uEye;
  vec3 path = end - origin;
  float dist = length(path);
  vec3 ray = path / max(dist, 1e-12);
  ivec2 cell = ivec2(gl_FragCoord.xy) % 4;
  float jitter = fract((BAYER[cell.y * 4 + cell.x] + 0.5) / 16.0 + uShift);
  vec4 texel = texture(tColor, vUv);
  meet(origin, ray);
  float transmittance = arriving(dist);
  vec3 surface = texel.rgb * transmittance;
  vec3 inscatter = vec3(0.0);
  for (int k = 0; k < MEDIA; ++k) {
${terms.join("\n")}
  }
  if (uMatte == 1) outColor = vec4(surface + texel.a * inscatter, texel.a);
  else outColor = vec4(surface + inscatter, 1.0 - (1.0 - texel.a) * transmittance);
}
`;
}
