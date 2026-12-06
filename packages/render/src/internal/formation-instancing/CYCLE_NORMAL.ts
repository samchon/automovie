/** Rotate the model-space normal by the member's cycle matrix. */
export const CYCLE_NORMAL: string = `
objectNormal = mat3(automovieCycleMatrix()) * objectNormal;
`;
