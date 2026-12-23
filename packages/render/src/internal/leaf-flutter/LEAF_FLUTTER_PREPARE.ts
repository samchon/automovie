/** Read the leaf's placement, base and turn once for its vertex. */
export const LEAF_FLUTTER_PREPARE: string = `
mat4 automovieLeafM = automovieLeafPlace();
vec3 automovieLeafB;
mat3 automovieLeafR = automovieLeafTurn(automovieLeafM, automovieLeafB);
`;
