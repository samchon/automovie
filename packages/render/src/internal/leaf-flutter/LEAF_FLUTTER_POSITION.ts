/**
 * Turn the model-space vertex about its leaf's base in world space and bring
 * the move back through the placement, so any affine instance stays exact.
 */
export const LEAF_FLUTTER_POSITION: string = `
{
  mat4 automovieLeafM = automovieLeafPlace();
  vec3 automovieLeafB;
  mat3 automovieLeafR = automovieLeafTurn(automovieLeafM, automovieLeafB);
  vec3 automovieLeafW = (automovieLeafM * vec4(transformed, 1.0)).xyz - automovieLeafB;
  transformed += inverse(mat3(automovieLeafM)) *
    (automovieLeafR * automovieLeafW - automovieLeafW);
}
`;
