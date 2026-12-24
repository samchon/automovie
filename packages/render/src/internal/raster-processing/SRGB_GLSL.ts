/**
 * GLSL of the sRGB curve, as `decodeSrgb` and `encodeSrgb` give it for one
 * number: `decodeDisplay` from the encoded value to light, `encodeDisplay` back.
 */
export const SRGB_GLSL: string = `vec3 decodeDisplay(vec3 c) {
  return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThanEqual(c, vec3(0.04045))));
}
vec3 encodeDisplay(vec3 c) {
  return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, 12.92 * c, vec3(lessThanEqual(c, vec3(0.0031308))));
}`;
