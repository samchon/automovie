/**
 * Turn the model-space normal and tangent with their piece: a normal through the
 * placement's inverse transpose, a tangent through the placement itself.
 */
export const WIND_BEND_NORMAL: string = `
{
  mat3 automovieBendL = mat3(automovieBendM);
  // A vector before a matrix is multiplied by its transpose.
  objectNormal = (automovieBendR * (objectNormal * automovieBendI)) * automovieBendL;
  #ifdef USE_TANGENT
    objectTangent = automovieBendI *
      (automovieBendR * (automovieBendL * objectTangent));
  #endif
}
`;
