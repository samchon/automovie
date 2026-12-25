/**
 * Turn the model-space normal and tangent with their leaf: a normal through the
 * placement's inverse transpose, a tangent through the placement itself.
 */
export const WIND_BEND_NORMAL: string = `
{
  mat3 automovieBendL = mat3(automovieBendM);
  objectNormal = transpose(automovieBendL) *
    (automovieBendR * (transpose(inverse(automovieBendL)) * objectNormal));
  #ifdef USE_TANGENT
    objectTangent = inverse(automovieBendL) *
      (automovieBendR * (automovieBendL * objectTangent));
  #endif
}
`;
