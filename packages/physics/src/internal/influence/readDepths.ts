import type { IFlowSolid } from "./IFlowSolid";

/** Read the least and the greatest height of a solid above a plane. */
export function readDepths(
  { middle, half, rod, rounds, mesh, faces, reach }: IFlowSolid,
  [nx, ny, nz]: readonly [number, number, number],
  height: number,
): [number, number] {
  const over = ([x, y, z]: readonly [number, number, number]): number => height +
    nx * x +
    ny * y +
    nz * z;
  if (rounds.length > 0) {
    const all: readonly number[] = rounds.map(({ place }) => over(place));
    return [Math.min(...all) - half[0], Math.max(...all) + half[0]];
  }
  if (rod) {
    const lean: number = Math.abs(
      nx * rod.way[0] + ny * rod.way[1] + nz * rod.way[2],
    );
    const extent: number = rod.half * lean +
      rod.radius * Math.sqrt(Math.max(0, 1 - lean * lean));
    return [over(middle) - extent, over(middle) + extent];
  }
  const [points, stride]: [Float64Array, number] = mesh
    ? [mesh, 9]
    : [faces, 13];
  let [low, high]: [number, number] = [Infinity, -Infinity];
  for (let at: number = 0; at < points.length; at += stride)
    for (let k: number = 0; k < 9; k += 3) {
      const one: number = height +
        nx * points[at +
        k] +
        ny * points[at +
        k +
        1] +
        nz * points[at +
        k +
        2];
      low = Math.min(low, one);
      high = Math.max(high, one);
    }
  return low <= high
    ? [low, high]
    : [over(middle) - reach, over(middle) + reach];
}
