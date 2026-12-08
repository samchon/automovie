/** Place the model-space vertex by the member's cycle matrix. */
export const CYCLE_POSITION: string = `
transformed = (automovieCycleMatrix() * vec4(transformed, 1.0)).xyz;
`;
