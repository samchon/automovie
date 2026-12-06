/**
 * Two angle triples mixed at a ratio, each component linearly.
 */
export function prepareMix(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): (w: number) => readonly [number, number, number] {
  const x: number = b[0] - a[0];
  const y: number = b[1] - a[1];
  const z: number = b[2] - a[2];
  return (w) => [a[0] + x * w, a[1] + y * w, a[2] + z * w];
}
