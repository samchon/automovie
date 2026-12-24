/** Write a number as a GLSL float, to a ten-thousandth. */
export function writeGlslFloat(value: number): string {
  return value.toFixed(4);
}
