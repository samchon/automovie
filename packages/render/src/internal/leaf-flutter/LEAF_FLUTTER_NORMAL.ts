/**
 * Turn the model-space normal and tangent with their leaf: a normal through the
 * placement's inverse transpose, a tangent through the placement itself.
 */
export const LEAF_FLUTTER_NORMAL: string = `
{
  mat4 automovieLeafM = automovieLeafPlace();
  vec3 automovieLeafB;
  mat3 automovieLeafR = automovieLeafTurn(automovieLeafM, automovieLeafB);
  mat3 automovieLeafL = mat3(automovieLeafM);
  objectNormal = transpose(automovieLeafL) *
    (automovieLeafR * (transpose(inverse(automovieLeafL)) * objectNormal));
  #ifdef USE_TANGENT
    objectTangent = inverse(automovieLeafL) *
      (automovieLeafR * (automovieLeafL * objectTangent));
  #endif
}
`;
