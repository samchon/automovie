/**
 * Signed whole degrees as a fixed-width label, so ids sort as they read.
 */
export function degreeLabel(degrees: number): string {
  const rounded: number = Math.round(degrees);
  const magnitude: string = Math.abs(rounded).toString().padStart(3, "0");
  return rounded < 0 ? `n${magnitude}` : magnitude;
}
