export function prepareMixHumanPostureShapeFromLerp(
  a: number,
  b: number,
  weight: number,
): number {
  return a + (b - a) * weight;
}
