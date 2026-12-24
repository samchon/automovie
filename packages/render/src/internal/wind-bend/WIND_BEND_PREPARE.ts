/** Read the leaf's placement, base and turn once for its vertex. */
export const WIND_BEND_PREPARE: string = `
mat4 automovieBendM = automovieBendPlace();
vec3 automovieBendB;
mat3 automovieBendR = automovieBendTurn(automovieBendM, automovieBendB);
`;
