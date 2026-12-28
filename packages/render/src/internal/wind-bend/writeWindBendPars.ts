/**
 * Write the declarations of a bend that sums `gusts` harmonics, at least one:
 * the wind's numbers from `AutoMoviePhysicsWind.plates`,
 * each piece's anchor (`base`) and tip, and the turn about the anchor in world space.
 *
 * The turn is `atan(slope * p)` about `d × across`, `d` the unit way from base to
 * tip and `across` the shear-scaled mean square to it at the beam's midpoint:
 * the tip's turn of Habel, Kusternig and Wimmer (2009) that
 * `AutoMoviePhysicsWind.sway` gives the same beam there. Its cosine and sine come
 * from the tangent alone, and the rotation from Rodrigues' formula. Each gust's
 * phase arrives already advanced to the frame's second.
 *
 * The placement is that of the vertex: of its member in a batch or a crowd and of
 * its bones in a skin. So the pieces on a carrier that bends turn as those on a rigid
 * one. Four texels for each of four bones is what a skinned piece costs more.
 */
export function writeWindBendPars(gusts: number): string {
  return `
uniform vec3 automovieBendMean;
uniform vec3 automovieBendDirection;
uniform vec2 automovieBendShear;
uniform float automovieBendSlope;
uniform float automovieBendLength;
uniform vec3 automovieBendGusts[${gusts}];
attribute vec3 automovieBendBase;
attribute vec3 automovieBendTip;

mat4 automovieBendPlace() {
  mat4 place = modelMatrix;
  #ifdef USE_BATCHING
    place *= getBatchingMatrix(getIndirectIndex(gl_DrawID));
  #endif
  #ifdef USE_INSTANCING
    place *= instanceMatrix;
  #endif
  #ifdef USE_SKINNING
    mat4 bones =
      skinWeight.x * getBoneMatrix(skinIndex.x) +
      skinWeight.y * getBoneMatrix(skinIndex.y) +
      skinWeight.z * getBoneMatrix(skinIndex.z) +
      skinWeight.w * getBoneMatrix(skinIndex.w);
    // A dual quaternion skeleton keeps numbers of its own in the last row.
    bones[0][3] = bones[1][3] = 0.0;
    place *= bindMatrixInverse * bones * bindMatrix;
  #endif
  return place;
}

mat3 automovieBendTurn(const in mat4 place, out vec3 base) {
  base = (place * vec4(automovieBendBase, 1.0)).xyz;
  vec3 d = normalize((place * vec4(automovieBendTip, 1.0)).xyz - base);
  vec3 middle = base + d * (0.5 * automovieBendLength);
  float scale = automovieBendShear.y == 0.0
    ? 1.0
    : pow(max(middle.y, 0.0) / automovieBendShear.x, automovieBendShear.y);
  vec3 across = scale * (automovieBendMean - d * dot(d, automovieBendMean));
  float load = dot(across, across);
  if (load == 0.0) return mat3(1.0);
  float along = dot(automovieBendDirection, middle);
  float factor = 1.0;
  for (int i = 0; i < ${gusts}; ++i)
    factor += automovieBendGusts[i].x *
      cos(automovieBendGusts[i].z + automovieBendGusts[i].y * along);
  float slope = automovieBendSlope * load * factor;
  float c = inversesqrt(1.0 + slope * slope);
  float s = slope * c;
  vec3 k = normalize(cross(d, across));
  mat3 K = mat3(0.0, k.z, -k.y, -k.z, 0.0, k.x, k.y, -k.x, 0.0);
  // Rodrigues outer-product form avoids a full 3x3 matrix product.
  return c * mat3(1.0) + (1.0 - c) * outerProduct(k, k) + s * K;
}
`;
}
