import * as THREE from "three";

import type { IMediumLightShadow } from "./IMediumLightShadow";

const FLAT: string = `vec4 c = uShadowMatrix# * vec4(x, 1.0); c.xyz /= c.w; c.z += uBias#;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;`;

function placed(shadow: IMediumLightShadow): Record<string, unknown> {
  return { uShadowMatrix: shadow.matrix };
}

/**
 * How the haze reads each kind of shadow map: the sampler, the uniforms beside
 * the map and its bias, and the visible share at `x`. `#` stands for the
 * light's index.
 *
 * A cube holds each face's perspective depth along its axis, the largest
 * component of the vector from the light, as the renderer's own lookup reads it.
 */
export const MEDIUM_SHADOWS: {
  readonly [Kind in IMediumLightShadow["kind"]]: {
    readonly sampler: "sampler2D" | "sampler2DShadow" | "samplerCubeShadow";
    readonly uniforms: string;
    readonly visible: string;
    readonly values: (shadow: IMediumLightShadow) => Record<string, unknown>;
  };
} = {
  pcf: {
    sampler: "sampler2DShadow",
    uniforms: "uniform mat4 uShadowMatrix#;",
    visible: `${FLAT}
  return texture(uShadow#, c.xyz);`,
    values: placed,
  },
  vsm: {
    sampler: "sampler2D",
    uniforms: "uniform mat4 uShadowMatrix#;",
    visible: `${FLAT}
  vec2 m = texture(uShadow#, c.xy).rg;
  if (c.z <= m.x) return 1.0;
  float variance = max(m.y * m.y, 1e-7);
  float d = c.z - m.x;
  return clamp(variance / (variance + d * d), 0.0, 1.0);`,
    values: placed,
  },
  basic: {
    sampler: "sampler2D",
    uniforms: "uniform mat4 uShadowMatrix#;",
    visible: `${FLAT}
  return c.z <= texture(uShadow#, c.xy).r ? 1.0 : 0.0;`,
    values: placed,
  },
  point: {
    sampler: "samplerCubeShadow",
    uniforms: "uniform vec2 uNearFar#;",
    visible: `vec3 v = x - uPosition#;
  vec3 a = abs(v);
  float z = max(max(a.x, a.y), a.z);
  float near = uNearFar#.x;
  float far = uNearFar#.y;
  if (z < near || z > far) return 1.0;
  return texture(uShadow#, vec4(normalize(v), far * (z - near) / (z * (far - near)) + uBias#));`,
    values: ({ near, far }: IMediumLightShadow): Record<string, unknown> => ({
      uNearFar: new THREE.Vector2(near, far),
    }),
  },
};
