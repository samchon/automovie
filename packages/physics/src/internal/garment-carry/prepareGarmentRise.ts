import type { AutoMovieGeometryMeshFollow } from "@automovie/geometry";

import type { IGarmentRise } from "./IGarmentRise";

/**
 * Prepare to read which point of a surface stands farthest out through a flat triangle over it.
 *
 * The nearest places of a few samples of the triangle tell nothing of a point that rises between them. So the surface
 * is walked over from the face below the triangle, as far as it lies within the outline of the triangle.
 *
 * @param offsets Change in half thickness of each face, which it stands out by.
 */
export function prepareGarmentRise(
  sheet: AutoMovieGeometryMeshFollow.ISheet,
  offsets?: Float64Array,
): IGarmentRise {
  const { indices, starts, faces } = sheet;
  const marks: Uint32Array = new Uint32Array(indices.length / 3);
  let stamp: number = 0;
  const waiting: number[] = [];
  /** Shares of the triangle's corners in the places below the corners of a face, and their heights over it. */
  const [shares, heights]: [Float64Array, Float64Array] = [
    new Float64Array(9),
    new Float64Array(3),
  ];
  return rise;

  function rise(
    positions: ArrayLike<number>, normals: ArrayLike<number>, from: number, triangle: ArrayLike<number>,
    up: ArrayLike<number>, reach: number, out: Float64Array,
  ): number {
    const [ax, ay, az] = [triangle[0]!, triangle[1]!, triangle[2]!];
    const [bx, by, bz] = [
      triangle[3]! - ax,
      triangle[4]! - ay,
      triangle[5]! - az,
    ];
    const [cx, cy, cz] = [
      triangle[6]! - ax,
      triangle[7]! - ay,
      triangle[8]! - az,
    ];
    const [nx, ny, nz] = [
      by * cz - bz * cy,
      bz * cx - bx * cz,
      bx * cy - by * cx,
    ];
    const square: number = nx * nx + ny * ny + nz * nz;
    if (square === 0) return -Infinity;
    const scale: number = (nx * up[0]! + ny * up[1]! + nz * up[2]! < 0 ? -1 : 1) /
      Math.sqrt(square);
    const [ux, uy, uz] = [scale * nx, scale * ny, scale * nz];
    let most: number = -Infinity;
    if (++stamp > 0xffffffff) {
      marks.fill(0);
      stamp = 1;
    }
    marks[from] = stamp;
    waiting.push(from);
    for (
      let face: number | undefined = waiting.pop();
      face !== undefined;
      face = waiting.pop()
    ) {
      if (turnsAway(face)) continue;
      for (let corner: number = 0; corner < 3; ++corner) {
        const at: number = 3 * indices[3 * face + corner]!;
        const [x, y, z] = [
          positions[at]! - ax,
          positions[at + 1]! - ay,
          positions[at + 2]! - az,
        ];
        heights[corner] = x * ux + y * uy + z * uz;
        const b: number = ((y * cz -
          z * cy) * nx +
          (z * cx -
          x * cz) * ny +
          (x * cy -
          y * cx) * nz) /
          square;
        const c: number = ((by * z -
          bz * y) * nx +
          (bz * x -
          bx * z) * ny +
          (bx * y -
          by * x) * nz) /
          square;
        shares[3 * corner] = 1 - b - c;
        shares[3 * corner + 1] = b;
        shares[3 * corner + 2] = c;
      }
      for (let corner: number = 0; corner < 3; ++corner) {
        read(face, corner);
        pass(3 * face, corner, (corner + 1) % 3);
      }
    }
    return most;

    /** Whether a face looks away from the triangle, as the far side of what is thin does. */
    function turnsAway(face: number): boolean {
      const [p, q, r] = [
        3 * indices[3 * face]!,
        3 * indices[3 * face + 1]!,
        3 * indices[3 * face + 2]!,
      ];
      const [sx, sy, sz] = [
        positions[q]! - positions[p]!,
        positions[q + 1]! - positions[p + 1]!,
        positions[q + 2]! - positions[p + 2]!,
      ];
      const [tx, ty, tz] = [
        positions[r]! - positions[p]!,
        positions[r + 1]! - positions[p + 1]!,
        positions[r + 2]! - positions[p + 2]!,
      ];
      return (sy * tz -
        sz * ty) * ux + (sz * tx -
        sx * tz) * uy + (sx * ty -
        sy * tx) * uz <=
        0;
    }

    /** Keep a corner of a face if it stands out farther than all before it. */
    function read(face: number, corner: number): void {
      const [a, b, c] = [
        shares[3 * corner]!,
        shares[3 * corner + 1]!,
        shares[3 * corner + 2]!,
      ];
      if (a < 0 || b < 0 || c < 0 || heights[corner]! > reach) return;
      const at: number = 3 * indices[3 * face + corner]!;
      const [x, y, z] = [normals[at]!, normals[at + 1]!, normals[at + 2]!];
      const along: number = x * ux + y * uy + z * uz;
      if (along <= 0) return;
      const length: number = Math.sqrt(x * x + y * y + z * z);
      const height: number = heights[corner]! * along / length +
        (offsets?.[face] ??
        0);
      if (height <= most) return;
      most = height;
      out[0] = a;
      out[1] = b;
      out[2] = c;
      out[3] = x / length;
      out[4] = y / length;
      out[5] = z / length;
      out[6] =
        (positions[at]! * x +
        positions[at +
        1]! * y +
        positions[at +
        2]! * z) / length + (offsets?.[face] ??
        0);
    }

    /** Go on over an edge, unless one side of the triangle has all of it outside. */
    function pass(base: number, i: number, j: number): void {
      for (let side: number = 0; side < 3; ++side)
        if (shares[3 * i + side]! < 0 && shares[3 * j + side]! < 0) return;
      const [row, other] = [indices[base + i]!, indices[base + j]!];
      for (let k: number = starts[row]!; k < starts[row + 1]!; ++k) {
        const next: number = faces[k]!;
        if (marks[next] === stamp) continue;
        if (
          indices[3 *
          next] !== other &&
          indices[3 * next +
          1] !== other &&
          indices[3 * next +
          2] !== other
        )
          continue;
        marks[next] = stamp;
        waiting.push(next);
      }
    }
  }
}
