import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import { buildBoxTree } from "../loose-simulation/buildBoxTree";
import { findBoxes } from "../loose-simulation/findBoxes";

/** Index posed tetrahedra and omit only verified shared interior faces. */
export function prepareTetrahedra(points: Float32Array, cells: Uint32Array): {
  readonly faces: number[];
  readonly contains: (x: number, y: number, z: number) => boolean;
} {
  const corners = new Uint32Array(cells.length);
  const bounds = new Float64Array(6 * (cells.length / 4));
  const faces: number[] = [];
  const byFace = new Map<string, number>();
  const opposite: number[] = [];
  const hidden = new Set<number>();
  function side(a: number, b: number, c: number, x: number, y: number, z: number): number {
    return AutoMovieGeometryBinary64Operations.orient3d(
      points[a]!, points[a + 1]!, points[a + 2]!,
      points[b]!, points[b + 1]!, points[b + 2]!,
      points[c]!, points[c + 1]!, points[c + 2]!, x, y, z,
    );
  }
  function face(a: number, b: number, c: number, d: number): void {
    const key = [a, b, c].sort((i, j) => i - j).join("/");
    const known = byFace.get(key);
    if (known === undefined) byFace.set(key, faces.length);
    else {
      const other = opposite[known / 3]!;
      const first = side(a, b, c, points[other]!, points[other + 1]!, points[other + 2]!);
      const second = side(a, b, c, points[d]!, points[d + 1]!, points[d + 2]!);
      if (first && second && Math.sign(first) !== Math.sign(second)) {
        hidden.add(known);
        return;
      }
    }
    opposite.push(d);
    faces.push(a, b, c);
  }
  for (let i = 0; i < cells.length; i += 4) {
    const a = 3 * cells[i]!;
    const b = 3 * cells[i + 1]!;
    const c = 3 * cells[i + 2]!;
    const d = 3 * cells[i + 3]!;
    corners.set([a, b, c, d], i);
    for (let k = 0; k < 3; ++k) {
      const at = 6 * (i / 4) + k;
      bounds[at] = Math.min(points[a + k]!, points[b + k]!, points[c + k]!, points[d + k]!);
      bounds[at + 3] = Math.max(points[a + k]!, points[b + k]!, points[c + k]!, points[d + k]!);
    }
    face(a, b, c, d);
    face(a, b, d, c);
    face(a, c, d, b);
    face(b, c, d, a);
  }
  if (hidden.size) {
    let out = 0;
    for (let i = 0; i < faces.length; i += 3)
      if (!hidden.has(i)) {
        faces[out++] = faces[i]!;
        faces[out++] = faces[i + 1]!;
        faces[out++] = faces[i + 2]!;
      }
    faces.length = out;
  }
  const tree = buildBoxTree(bounds);
  const query: Float64Array = new Float64Array(6);
  // Zero means unread, two means flat. The remaining signs are fixed at this pose.
  const orientations: Int8Array = new Int8Array(cells.length / 4);
  return {
    faces,
    contains(x, y, z) {
      query[0] = x;
      query[1] = y;
      query[2] = z;
      query[3] = x;
      query[4] = y;
      query[5] = z;
      for (const cell of findBoxes(tree, bounds, query, 0)) {
        const i = 4 * cell;
        const a = corners[i]!;
        const b = corners[i + 1]!;
        const c = corners[i + 2]!;
        const d = corners[i + 3]!;
        let sign: number = orientations[cell]!;
        if (sign === 0) {
          sign = Math.sign(side(a, b, c, points[d]!, points[d + 1]!, points[d + 2]!)) || 2;
          orientations[cell] = sign;
        }
        if (sign !== 2 && sign * side(a, b, c, x, y, z) >= 0 &&
          sign * side(a, d, b, x, y, z) >= 0 &&
          sign * side(a, c, d, x, y, z) >= 0 &&
          sign * side(b, d, c, x, y, z) >= 0) return true;
      }
      return false;
    },
  };
}
