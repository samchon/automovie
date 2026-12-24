import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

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
  const [ex, ey, ez]: readonly number[] = b.map(
    (value, axis) => value - a[axis],
  );
  const [cx, cy, cz]: readonly number[] = c.map(
    (value, axis) => value - a[axis],
  );
  const [dx, dy, dz]: readonly number[] = d.map(
    (value, axis) => value - a[axis],
  );
  const [px, py, pz]: readonly number[] = [
    ey * cz - ez * cy,
    ez * cx - ex * cz,
    ex * cy - ey * cx,
  ];
  const [qx, qy, qz]: readonly number[] = [
    dy * ez - dz * ey,
    dz * ex - dx * ez,
    dx * ey - dy * ex,
  ];
  const long: number = Math.sqrt(ex * ex + ey * ey + ez * ez);
  return Math3.atan2(
    ((py * qz - pz * qy) * ex + (pz * qx - px * qz) * ey + (px * qy - py * qx) * ez) / long,
    px * qx + py * qy + pz * qz,
  );
}
