/**
 * The shader statement that moves a projected mark four steps of a 24-bit depth
 * buffer toward the eye. The buffer's range is 2 in clip units, so one step is
 * `2^-23`, and far away, where a step is longer than the lead in the scene, the
 * mark still wins against the surface it lies on.
 */
export const INSPECTION_DEPTH_STEPS: string = [
  "#ifdef USE_REVERSED_DEPTH_BUFFER",
  `  gl_Position.z += gl_Position.w * ${(4 * (1 / 8388608)).toExponential(8)};`,
  "#else",
  `  gl_Position.z -= gl_Position.w * ${(4 * (1 / 8388608)).toExponential(8)};`,
  "#endif",
].join("\n");
