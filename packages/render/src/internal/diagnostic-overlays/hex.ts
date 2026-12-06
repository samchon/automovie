/**
 * Six-digit hex of an sRGB colour.
 */
export function hex(color: number): string {
  return color.toString(16).padStart(6, "0");
}
