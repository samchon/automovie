/**
 * Turn the model-space vertex about its piece's anchor in world space and bring
 * the move back through the placement, so any affine instance stays exact.
 */
export const WIND_BEND_POSITION: string = `
{
  vec3 automovieBendW = (automovieBendM * vec4(transformed, 1.0)).xyz - automovieBendB;
  transformed += automovieBendI *
    (automovieBendR * automovieBendW - automovieBendW);
}
`;
