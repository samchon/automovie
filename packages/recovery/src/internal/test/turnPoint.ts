/** Turn a point by roll after pitch after yaw, in degrees, onto camera axes. */
export function turnPoint(
  [x, y, z]: readonly [number, number, number],
  yaw: number,
  pitch: number,
  roll: number,
): [number, number, number] {
  const radians: number = Math.PI / 180;
  const a: number = yaw * radians;
  const b: number = -pitch * radians;
  const c: number = roll * radians;
  const x1: number = x * Math.cos(a) + z * Math.sin(a);
  const z1: number = -x * Math.sin(a) + z * Math.cos(a);
  const y2: number = y * Math.cos(b) - z1 * Math.sin(b);
  const z2: number = y * Math.sin(b) + z1 * Math.cos(b);
  return [x1 * Math.cos(c) - y2 * Math.sin(c), x1 * Math.sin(c) + y2 * Math.cos(c), z2];
}
