import type { IAutoMovieVector3 } from "@automovie/interface";

import { separatesAlong } from "./separatesAlong";

type Triangle = readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

/**
 * Prove by one fixed direction that two moving triangles keep more than
 * `separation` metres apart, for all their corners, edges and faces together.
 *
 * It tries the coordinate axes, both normals and the way between both centres, the
 * last two at each end. That projects at most nine times twelve corners. Proving the
 * pair by its fifteen feature tests projects at least 120, so a caller can ask this
 * first. A pair that fails an early feature test pays for this one besides.
 *
 * @param from Corners of both triangles at the begin.
 * @param to The same corners at the end.
 * @returns `false` when no such direction was found, which proves nothing.
 */
export function areTrianglesSeparated(
  from: readonly [Triangle, Triangle],
  to: readonly [Triangle, Triangle],
  separation: number,
): boolean {
  const begin: readonly IAutoMovieVector3[] = [...from[0], ...from[1]];
  const end: readonly IAutoMovieVector3[] = [...to[0], ...to[1]];
  let size: number = 0;
  for (const places of [begin, end])
    for (const { x, y, z } of places)
      size = Math.max(size, Math.abs(x), Math.abs(y), Math.abs(z));
  function along(x: number, y: number, z: number): boolean {
    return separatesAlong(begin, end, 3, size, separation, x, y, z);
  }
  function normal([a, b, c]: Triangle): boolean {
    const ux: number = b.x - a.x;
    const uy: number = b.y - a.y;
    const uz: number = b.z - a.z;
    const vx: number = c.x - a.x;
    const vy: number = c.y - a.y;
    const vz: number = c.z - a.z;
    return along(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
  }
  function centres([[a, b, c], [d, e, f]]: readonly [Triangle, Triangle]): boolean {
    return along(
      a.x + b.x + c.x - d.x - e.x - f.x,
      a.y + b.y + c.y - d.y - e.y - f.y,
      a.z + b.z + c.z - d.z - e.z - f.z,
    );
  }
  return (
    along(1, 0, 0) || along(0, 1, 0) || along(0, 0, 1) ||
    normal(from[0]) || normal(from[1]) || normal(to[0]) || normal(to[1]) ||
    centres(from) || centres(to)
  );
}
