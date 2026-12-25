import { readFoldTurn } from "./readFoldTurn";

/**
 * Read the angle by which two triangles are folded at their common side, radians.
 *
 * It is 0 when they lie in one plane on both sides of it. Its sign changes when one of both, the
 * direction of the side or the order of the triangles, changes, and stays when both do.
 *
 * @param a First end of the side.
 * @param b Its other end.
 * @param c Corner of the first triangle across from it.
 * @param d The one of the second triangle.
 */
export function readFold(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[],
): number {
  const [[ex, ey, ez], [cx, cy, cz], [dx, dy, dz]]: readonly (readonly number[])[] = [b, c, d].map(
    (corner) => corner.map((value, axis) => value - a[axis]),
  );
  return readFoldTurn(
    ey * cz - ez * cy,
    ez * cx - ex * cz,
    ex * cy - ey * cx,
    dy * ez - dz * ey,
    dz * ex - dx * ez,
    dx * ey - dy * ex,
    ex,
    ey,
    ez,
  );
}
