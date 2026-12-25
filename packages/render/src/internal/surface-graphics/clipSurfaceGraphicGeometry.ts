import * as THREE from "three";

import type { ISurfaceGraphicAnchor } from "./ISurfaceGraphicAnchor";
import type { ISurfaceOutlineCell } from "./ISurfaceOutlineCell";
import { signedTriangleArea2 } from "./signedTriangleArea2";

/**
 * Clip a surface graphic's flat geometry to the triangles of its surface, and
 * lay it on them where they have a relief.
 *
 * No triangle then paints where the face has no surface. The geometry lies in
 * the face frame's XZ plane, as every graphic mesh does. Each of its triangles
 * is clipped against each cell by Sutherland–Hodgman (Sutherland and
 * Hodgman 1974, "Reentrant Polygon Clipping", Communications of the ACM 17(1)),
 * and the convex piece left is fanned back into triangles. Every attribute,
 * position, normal and texture coordinate alike, is interpolated linearly along
 * the clipped edges, which is exact for the attributes of a flat triangle, and
 * each piece keeps its triangle's winding; a piece with no area, left where a
 * clip edge runs along a triangle, is dropped. The result is unindexed; the
 * input is disposed.
 *
 * @param geometry A graphic mesh's geometry in the face frame, `y` ignored.
 * @param cells The surface's triangles, whose projections on the face do not
 *   overlap.
 * @param anchors Receives where each vertex lies on the surface, for cells with a
 *   relief.
 * @returns A new geometry with the same attributes, covering exactly the part
 *   of the input inside the cells.
 */
export function clipSurfaceGraphicGeometry(
  geometry: THREE.BufferGeometry,
  cells: readonly ISurfaceOutlineCell[],
  anchors?: ISurfaceGraphicAnchor[],
): THREE.BufferGeometry {
  const names: string[] = Object.keys(geometry.attributes);
  const sizes: number[] = names.map(
    (name: string): number => geometry.getAttribute(name).itemSize,
  );
  const position: number = names.indexOf("position");
  const offset: number = sizes
    .slice(0, position)
    .reduce((sum: number, n: number): number => sum + n, 0);

  // One vertex is all its attributes in a row, position's x and z found at
  // their offsets.
  function vertex(index: number): number[] {
    return names.flatMap((name: string): number[] => {
      const attribute:
        | THREE.BufferAttribute
        | THREE.InterleavedBufferAttribute = geometry.getAttribute(name);
      return Array.from(
        { length: attribute.itemSize },
        (_: unknown, k: number): number => attribute.getComponent(index, k),
      );
    });
  }
  function x(v: number[]): number {
    return v[offset]!;
  }
  function z(v: number[]): number {
    return v[offset + 2]!;
  }
  // Twice the signed area of a triangle in the XZ plane.
  function turn(a: number[], b: number[], c: number[]): number {
    return (x(b) - x(a)) * (z(c) - z(a)) - (z(b) - z(a)) * (x(c) - x(a));
  }
  const shading: number = names.indexOf("normal");
  const normalAt: number = sizes
    .slice(0, Math.max(0, shading))
    .reduce((sum: number, n: number): number => sum + n, 0);
  // Put a flat vertex on the surface over its cell.
  function lay(flat: number[], cell: ISurfaceOutlineCell): number[] {
    const { a, b, c, relief }: ISurfaceOutlineCell = cell;
    if (relief === undefined) return flat;
    const at: THREE.Vector2 = new THREE.Vector2(x(flat), z(flat));
    const whole: number = signedTriangleArea2(a, b, c);
    const second: number = signedTriangleArea2(a, at, c) / whole;
    const third: number = signedTriangleArea2(a, b, at) / whole;
    const shares: readonly [number, number, number] = [
      1 - second - third,
      second,
      third,
    ];
    anchors?.push({ cell, shares });
    const laid: number[] = [...flat];
    laid[offset + 1] = shares.reduce(
      (sum: number, share: number, k: number): number => sum + share * relief.heights[k]!,
      0,
    );
    if (shading >= 0) {
      const normal: THREE.Vector3 = new THREE.Vector3();
      shares.forEach((share: number, k: number): void => {
        normal.addScaledVector(relief.normals[k]!, share);
      });
      normal.normalize();
      laid.splice(normalAt, 3, normal.x, normal.y, normal.z);
    }
    return laid;
  }
  const out: number[][] = names.map((): number[] => []);
  function emit(v: number[]): void {
    let at: number = 0;
    sizes.forEach((size: number, slot: number): void => {
      for (let k: number = 0; k < size; ++k) out[slot]!.push(v[at + k]!);
      at += size;
    });
  }

  const index: ArrayLike<number> | null = geometry.getIndex()?.array ?? null;
  const count: number =
    index === null ? geometry.getAttribute("position").count : index.length;
  for (let t: number = 0; t + 2 < count; t += 3) {
    const triangle: number[][] = [0, 1, 2].map((k: number): number[] =>
      vertex(index === null ? t + k : index[t + k]!),
    );
    // A fanned piece must turn as its triangle turns; a piece that does not,
    // left where a clip edge runs along the triangle, has no area to paint.
    const facing: number = Math.sign(
      turn(triangle[0]!, triangle[1]!, triangle[2]!),
    );
    const [lowX, highX, lowZ, highZ]: number[] = [
      Math.min(...triangle.map(x)),
      Math.max(...triangle.map(x)),
      Math.min(...triangle.map(z)),
      Math.max(...triangle.map(z)),
    ];
    for (const cell of cells) {
      if (
        Math.min(cell.a.x, cell.b.x, cell.c.x) > highX! ||
        Math.max(cell.a.x, cell.b.x, cell.c.x) < lowX! ||
        Math.min(cell.a.y, cell.b.y, cell.c.y) > highZ! ||
        Math.max(cell.a.y, cell.b.y, cell.c.y) < lowZ!
      )
        continue;
      let polygon: number[][] = triangle;
      for (const [p, q] of [
        [cell.a, cell.b],
        [cell.b, cell.c],
        [cell.c, cell.a],
      ] as const) {
        if (polygon.length === 0) break;
        // Signed distance to the left of the clip edge pq.
        function side(v: number[]): number {
          return (q.x - p.x) * (z(v) - p.y) - (q.y - p.y) * (x(v) - p.x);
        }
        const next: number[][] = [];
        polygon.forEach((current: number[], i: number): void => {
          const following: number[] = polygon[(i + 1) % polygon.length]!;
          const s: number = side(current);
          const e: number = side(following);
          if (s >= 0) next.push(current);
          if (s >= 0 !== e >= 0) {
            const f: number = s / (s - e);
            next.push(
              current.map(
                (value: number, k: number): number =>
                  value + (following[k]! - value) * f,
              ),
            );
          }
        });
        polygon = next;
      }
      for (let k: number = 1; k + 1 < polygon.length; ++k) {
        if (
          facing === 0 ||
          Math.sign(turn(polygon[0]!, polygon[k]!, polygon[k + 1]!)) !== facing
        )
          continue;
        emit(lay(polygon[0]!, cell));
        emit(lay(polygon[k]!, cell));
        emit(lay(polygon[k + 1]!, cell));
      }
    }
  }

  const clipped: THREE.BufferGeometry = new THREE.BufferGeometry();
  names.forEach((name: string, slot: number): void => {
    clipped.setAttribute(
      name,
      new THREE.Float32BufferAttribute(out[slot]!, sizes[slot]!),
    );
  });
  geometry.dispose();
  return clipped;
}
