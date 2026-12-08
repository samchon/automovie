import type { IMediumLight } from "./IMediumLight";
import type { IMediumLightShadow } from "./IMediumLightShadow";
import { registerMediumPointShadow } from "./registerMediumPointShadow";

/**
 * The GLSL expression for light `i`'s shadow visibility at step point `x`,
 * declaring the uniforms it reads; 1 for a light without a drawn shadow.
 */
export function mediumShadowTest(
  light: Pick<IMediumLight, "kind" | "shadow">,
  i: number,
  uniforms: string[],
): string {
  const shadow: IMediumLightShadow | null = light.shadow;
  if (shadow === null) return "1.0";
  uniforms.push(`uniform float uBias${i};`);
  if (shadow.kind === "point") {
    uniforms.push(
      `uniform samplerCubeShadow uShadow${i};`,
      `uniform vec2 uNearFar${i};`,
    );
    // The cube stores each face's perspective depth along its view axis, the
    // largest component of the light-to-point vector, as the renderer's own
    // point shadow lookup reads it.
    registerMediumPointShadow(i, uniforms);
    return `pointShadow${i}(x)`;
  }
  uniforms.push(`uniform mat4 uShadowMatrix${i};`);
  if (shadow.kind === "pcf") {
    uniforms.push(`uniform sampler2DShadow uShadow${i};`);
    uniforms.push(
      `float flatShadow${i}(vec3 x) { vec4 c = uShadowMatrix${i} * vec4(x, 1.0); c.xyz /= c.w; c.z += uBias${i};` +
        ` if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;` +
        ` return texture(uShadow${i}, c.xyz); }`,
    );
  } else if (shadow.kind === "vsm") {
    uniforms.push(`uniform sampler2D uShadow${i};`);
    uniforms.push(
      `float flatShadow${i}(vec3 x) { vec4 c = uShadowMatrix${i} * vec4(x, 1.0); c.xyz /= c.w; c.z += uBias${i};` +
        ` if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;` +
        ` vec2 m = texture(uShadow${i}, c.xy).rg; if (c.z <= m.x) return 1.0;` +
        ` float variance = max(m.y * m.y, 1e-7); float d = c.z - m.x; return clamp(variance / (variance + d * d), 0.0, 1.0); }`,
    );
  } else {
    uniforms.push(`uniform sampler2D uShadow${i};`);
    uniforms.push(
      `float flatShadow${i}(vec3 x) { vec4 c = uShadowMatrix${i} * vec4(x, 1.0); c.xyz /= c.w; c.z += uBias${i};` +
        ` if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;` +
        ` return c.z <= texture(uShadow${i}, c.xy).r ? 1.0 : 0.0; }`,
    );
  }
  return `flatShadow${i}(x)`;
}
