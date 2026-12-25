import * as THREE from "three";

import type { IMediumLightShadow } from "./IMediumLightShadow";

/** Find the finest view that holds `x`; outside of all, the light is full. */
function flat(visible: string): (views: number) => string {
  return (views: number): string => `vec4 c = vec4(0.0);
  bool held = false;
  for (int k = 0; k < ${views} && !held; ++k) {
    c = uShadowMatrix#[k] * vec4(x, 1.0);
    c.xyz /= c.w;
    vec4 tile = uShadowTile#[k];
    held = all(greaterThanEqual(c.xy, tile.xy)) && all(lessThanEqual(c.xy, tile.zw));
  }
  c.z += uBias#;
  if (!held || c.z > 1.0) return 1.0;
  ${visible}`;
}

function flatUniforms(views: number): string {
  return `uniform mat4 uShadowMatrix#[${views}];\nuniform vec4 uShadowTile#[${views}];`;
}

function flatValues({ views }: IMediumLightShadow): Record<string, unknown> {
  return {
    uShadowMatrix: views.map(
      ({ matrix }: IMediumLightShadow.IView): THREE.Matrix4 => matrix,
    ),
    uShadowTile: views.map(
      ({ tile }: IMediumLightShadow.IView): THREE.Vector4 => tile,
    ),
  };
}

/** Find the place `x` in a cube: its direction from the light and its depth there. */
function around(visible: string): () => string {
  return (): string => `vec3 v = x - uShadowFrom#;
  vec3 a = abs(v);
  float z = max(max(a.x, a.y), a.z);
  float near = uNearFar#.x;
  float far = uNearFar#.y;
  if (z < near || z > far) return 1.0;
  vec4 c = vec4(normalize(v), far * (z - near) / (z * (far - near)) + uBias#);
  ${visible}`;
}

function aroundUniforms(): string {
  return "uniform vec2 uNearFar#;\nuniform vec3 uShadowFrom#;";
}

function aroundValues(
  { near, far, position }: IMediumLightShadow,
): Record<string, unknown> {
  return { uNearFar: new THREE.Vector2(near, far), uShadowFrom: position };
}

/**
 * How the haze reads each kind of shadow map: the sampler, the uniforms beside
 * the map and its bias, and the visible share at `x`, for a count of views.
 * `#` stands for the light's index.
 *
 * A cube holds each face's perspective depth along its axis, the largest
 * component of the vector from the light, as the renderer's own lookup reads it.
 */
export const MEDIUM_SHADOWS: {
  readonly [Kind in IMediumLightShadow["kind"]]: {
    readonly sampler: "sampler2D" | "sampler2DShadow" | "samplerCube" | "samplerCubeShadow";
    readonly uniforms: (views: number) => string;
    readonly visible: (views: number) => string;
    readonly values: (shadow: IMediumLightShadow) => Record<string, unknown>;
  };
} = {
  pcf: {
    sampler: "sampler2DShadow",
    uniforms: flatUniforms,
    visible: flat("return texture(uShadow#, c.xyz);"),
    values: flatValues,
  },
  vsm: {
    sampler: "sampler2D",
    uniforms: flatUniforms,
    visible: flat(`vec2 m = texture(uShadow#, c.xy).rg;
  if (c.z <= m.x) return 1.0;
  float variance = max(m.y * m.y, 1e-7);
  float d = c.z - m.x;
  return clamp(variance / (variance + d * d), 0.0, 1.0);`),
    values: flatValues,
  },
  basic: {
    sampler: "sampler2D",
    uniforms: flatUniforms,
    visible: flat("return c.z <= texture(uShadow#, c.xy).r ? 1.0 : 0.0;"),
    values: flatValues,
  },
  point: {
    sampler: "samplerCubeShadow",
    uniforms: aroundUniforms,
    visible: around("return texture(uShadow#, c);"),
    values: aroundValues,
  },
  cube: {
    sampler: "samplerCube",
    uniforms: aroundUniforms,
    visible: around("return c.w <= texture(uShadow#, c.xyz).r ? 1.0 : 0.0;"),
    values: aroundValues,
  },
};
