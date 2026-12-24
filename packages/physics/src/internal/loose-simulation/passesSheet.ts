import type { AutoMovieGeometrySpatialSearchOperations as Search } from "@automovie/geometry";

/**
 * Whether a straight way leads from one side of a surface of triangles to the other.
 *
 * The way is cut with every triangle near it, and an odd number of cuts changes the side. A way
 * through an edge or a corner counts for one of the triangles there and not for two, because the
 * sign of an edge is read the same from both sides of it and a 0 is settled by the order of its
 * ends.
 *
 * @param sheet The triangles in a tree of boxes.
 * @param from Begin of the way in the frame of the surface.
 * @param to Its end.
 * @reference Embree f611b2d25283 (Apache-2.0), kernels/geometry/triangle_intersector_pluecker.h:
 *   corners seen from the begin of the way, and one sign for each edge that both its triangles
 *   share. No tolerance is taken over; https://github.com/RenderKit/embree
 * @reference Manifold 84d02588223e (Apache-2.0), src/boolean3.cpp, `Shadows`: a 0 is settled by an
 *   order that never changes, so no cut is lost or counted twice. The order here is that of the
 *   coordinates; https://github.com/elalish/manifold
 */
export function passesSheet(
  { box, leftChild, rightChild, first, span, corner }: Search.IRayHierarchy,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
): boolean {
  const [ox, oy, oz] = from;
  const [wx, wy, wz]: readonly number[] = [to[0] - ox, to[1] - oy, to[2] - oz];
  const least: readonly number[] = [0, 1, 2].map((axis) =>
    Math.min(from[axis], to[axis]),
  );
  const most: readonly number[] = [0, 1, 2].map((axis) =>
    Math.max(from[axis], to[axis]),
  );
  /** On which side the way passes the edge from one corner to another, both seen from its begin. */
  function left(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ): boolean {
    const side: number = wx * (ay * bz -
      az * by) +
      wy * (az * bx -
      ax * bz) +
      wz * (ax * by -
      ay * bx);
    return side > 0 ||
      (side === 0 &&
      (ax < bx ||
      (ax === bx &&
      (ay < by ||
      (ay === by &&
      az < bz)))));
  }
  let odd: boolean = false;
  const open: number[] = leftChild.length > 0 ? [0] : [];
  for (
    let node: number | undefined = open.pop();
    node !== undefined;
    node = open.pop()
  ) {
    const at: number = 6 * node;
    if (
      [0, 1, 2].some((axis) => box[at + axis] > most[axis] || box[at + 3 + axis] < least[axis])
    )
      continue;
    if (leftChild[node] >= 0) {
      open.push(rightChild[node], leftChild[node]);
      continue;
    }
    for (
      let triangle: number = first[node];
      triangle < first[node] + span[node];
      ++triangle
    ) {
      const k: number = 9 * triangle;
      const [ax, ay, az]: readonly number[] = [
        corner[k] - ox,
        corner[k + 1] - oy,
        corner[k + 2] - oz,
      ];
      const [bx, by, bz]: readonly number[] = [
        corner[k + 3] - ox,
        corner[k + 4] - oy,
        corner[k + 5] - oz,
      ];
      const [cx, cy, cz]: readonly number[] = [
        corner[k + 6] - ox,
        corner[k + 7] - oy,
        corner[k + 8] - oz,
      ];
      const side: boolean = left(ax, ay, az, bx, by, bz);
      if (
        left(bx, by, bz, cx, cy, cz) !== side ||
        left(cx, cy, cz, ax, ay, az) !== side
      )
        continue;
      const [ux, uy, uz, vx, vy, vz]: readonly number[] = [
        bx - ax,
        by - ay,
        bz - az,
        cx - ax,
        cy - ay,
        cz - az,
      ];
      const [nx, ny, nz]: readonly number[] = [
        uy * vz - uz * vy,
        uz * vx - ux * vz,
        ux * vy - uy * vx,
      ];
      const height: number = -(nx * ax + ny * ay + nz * az);
      if (height > 0 !== height + nx * wx + ny * wy + nz * wz > 0) odd = !odd;
    }
  }
  return odd;
}
