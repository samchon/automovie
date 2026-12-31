import { firstCorners } from "./firstCorners";

/**
 * Take one corner of each part of a surface that hangs together by common corners.
 *
 * Where nothing cuts the surface each part lies wholly on one side of a wall, so its one
 * corner tells of all the others.
 *
 * @param vertices Nine numbers for each triangle.
 * @param leads A writable copy of the first occurrence of each corner.
 * @returns The first number of each such corner, in rising order.
 */
export function surfaceStarts(vertices: Float64Array, leads: Int32Array = firstCorners(vertices)): Int32Array {
  // The first corner of a place leads to an earlier one of its part, or to itself where none is.
  for (let corner: number = 0; corner < leads.length; corner += 3) {
    join(corner, corner + 1);
    join(corner, corner + 2);
  }
  const starts: number[] = [];
  for (let corner: number = 0; corner < leads.length; ++corner)
    if (leads[corner] === corner) starts.push(3 * corner);
  return Int32Array.from(starts);

  function join(one: number, other: number): void {
    const [a, b]: readonly [number, number] = [first(one), first(other)];
    leads[Math.max(a, b)] = Math.min(a, b);
  }

  function first(corner: number): number {
    let at: number = corner;
    while (leads[at] !== at) {
      leads[at] = leads[leads[at]!]!;
      at = leads[at]!;
    }
    return at;
  }
}
