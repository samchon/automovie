/** Read the progress of impact on the staged delivery's falling speed curve. */
export function readStrikingStrokeImpactShare(speed: number): number {
  if (speed <= 0 || speed > 1)
    throw new Error("An impact speed share lies in (0, 1]");
  const product: number = Math.sqrt((speed * 1.875) / 30);
  return (1 + Math.sqrt(Math.max(0, 1 - 4 * product))) / 2;
}
