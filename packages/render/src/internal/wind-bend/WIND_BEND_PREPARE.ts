/** Read the piece's placement with its inverse, its anchor and its turn once for its vertex. */
export const WIND_BEND_PREPARE: string = `
mat4 automovieBendM = automovieBendPlace();
mat3 automovieBendI = inverse(mat3(automovieBendM));
vec3 automovieBendB;
mat3 automovieBendR = automovieBendTurn(automovieBendM, automovieBendB);
`;
