import { LEAF_FLUTTER_GUSTS } from "./LEAF_FLUTTER_GUSTS";

/**
 * The leaf's declarations: the wind's numbers from `AutoMoviePhysicsWind.leaves`,
 * each leaf's base and tip, and the turn about the base in world space.
 *
 * The turn is `atan(slope * p)` about `d × across`, `d` the unit way from base to
 * tip and `across` the shear-scaled mean square to it at the stem's midpoint:
 * the tip's turn of Habel, Kusternig and Wimmer (2009) that
 * `AutoMoviePhysicsWind.sway` gives the same beam there. Its cosine and sine come
 * from the tangent alone, and the rotation from Rodrigues' formula. Each gust's
 * phase arrives already advanced to the frame's second.
 */
export const LEAF_FLUTTER_PARS: string = `
uniform vec3 automovieLeafMean;
uniform vec3 automovieLeafDirection;
uniform vec2 automovieLeafShear;
uniform float automovieLeafSlope;
uniform float automovieLeafLength;
uniform vec3 automovieLeafGusts[${LEAF_FLUTTER_GUSTS}];
attribute vec3 automovieLeafBase;
attribute vec3 automovieLeafTip;

mat4 automovieLeafPlace() {
  #ifdef USE_INSTANCING
    return modelMatrix * instanceMatrix;
  #else
    return modelMatrix;
  #endif
}

mat3 automovieLeafTurn(const in mat4 place, out vec3 base) {
  base = (place * vec4(automovieLeafBase, 1.0)).xyz;
  vec3 d = normalize((place * vec4(automovieLeafTip, 1.0)).xyz - base);
  vec3 middle = base + d * (0.5 * automovieLeafLength);
  float scale = automovieLeafShear.y == 0.0
    ? 1.0
    : pow(max(middle.y, 0.0) / automovieLeafShear.x, automovieLeafShear.y);
  vec3 across = scale * (automovieLeafMean - d * dot(d, automovieLeafMean));
  float load = dot(across, across);
  if (load == 0.0) return mat3(1.0);
  float along = dot(automovieLeafDirection, middle);
  float factor = 1.0;
  for (int i = 0; i < ${LEAF_FLUTTER_GUSTS}; ++i)
    factor += automovieLeafGusts[i].x *
      cos(automovieLeafGusts[i].z + automovieLeafGusts[i].y * along);
  float slope = automovieLeafSlope * load * factor;
  float c = inversesqrt(1.0 + slope * slope);
  float s = slope * c;
  vec3 k = normalize(cross(d, across));
  mat3 K = mat3(0.0, k.z, -k.y, -k.z, 0.0, k.x, k.y, -k.x, 0.0);
  return mat3(1.0) + s * K + (1.0 - c) * (K * K);
}
`;
