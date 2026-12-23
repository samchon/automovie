/**
 * GLSL of the mean of a block of display-encoded pixels, by the rule of
 * `packDrawPixels` in 32-bit floats: colour is averaged as light and weighted by
 * its alpha, and one pixel keeps its own values. The mean has straight alpha.
 *
 * `corner` is the first texel, and `row` the step to the next row: 1 upwards or
 * -1 downwards.
 */
export const DISPLAY_AVERAGE: string = `vec3 decodeDisplay(vec3 c) {
  return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThanEqual(c, vec3(0.04045))));
}
vec3 encodeDisplay(vec3 c) {
  return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, 12.92 * c, vec3(lessThanEqual(c, vec3(0.0031308))));
}
vec4 averageDisplay(highp sampler2D source, ivec2 corner, int row, int factor) {
  if (factor == 1) {
    vec4 one = texelFetch(source, corner, 0);
    return one.a > 0.0 ? vec4(min(vec3(1.0), one.rgb / one.a), one.a) : vec4(0.0);
  }
  vec3 light = vec3(0.0);
  float alpha = 0.0;
  for (int y = 0; y < factor; ++y)
    for (int x = 0; x < factor; ++x) {
      vec4 texel = texelFetch(source, corner + ivec2(x, row * y), 0);
      if (texel.a <= 0.0) continue;
      light += texel.a * decodeDisplay(min(vec3(1.0), texel.rgb / texel.a));
      alpha += texel.a;
    }
  return alpha > 0.0 ? vec4(encodeDisplay(light / alpha), alpha / float(factor * factor)) : vec4(0.0);
}`;
