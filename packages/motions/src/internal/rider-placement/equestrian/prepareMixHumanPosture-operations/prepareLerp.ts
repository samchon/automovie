/**
 * A number between two, by weight.
 */
export function prepareLerp(a: number, b: number): (weight: number) => number {
  const apart: number = b - a;
  return (weight: number): number => a + apart * weight;
}
