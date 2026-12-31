import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";
import * as THREE from "three";

import type { ISurfaceClip } from "./ISurfaceClip";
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
 * @param clip The indexed surface triangles, whose projections on the face do not
 *   overlap.
 * @param anchors Receives where each vertex lies on the surface, for cells with a
 *   relief.
 * @returns A new geometry with the same attributes, covering exactly the part
 *   of the input inside the cells.
 */
export function clipSurfaceGraphicGeometry(
  geometry: THREE.BufferGeometry,
  clip: ISurfaceClip,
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

  const attributes: (
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
  )[] = names.map((name: string) => geometry.getAttribute(name));
  const stride: number = sizes.reduce((sum: number, n: number): number => sum + n, 0);

  // One vertex is all its attributes in a row, position's x and z found at
  // their offsets.
  function vertex(index: number): number[] {
    const row: number[] = new Array<number>(stride);
    let cursor: number = 0;
    for (let slot: number = 0; slot < attributes.length; ++slot) {
      const attribute = attributes[slot]!;
      const size: number = sizes[slot]!;
      for (let k: number = 0; k < size; ++k)
        row[cursor++] = attribute.getComponent(index, k);
    }
    return row;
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
  const layAt: THREE.Vector2 = new THREE.Vector2();
  const layNormal: THREE.Vector3 = new THREE.Vector3();
  // Put a flat vertex on the surface over its cell.
  function lay(flat: number[], cell: ISurfaceOutlineCell): number[] {
    const { a, b, c, relief }: ISurfaceOutlineCell = cell;
    if (relief === undefined) return flat;
    layAt.set(x(flat), z(flat));
    const whole: number = signedTriangleArea2(a, b, c);
    const second: number = signedTriangleArea2(a, layAt, c) / whole;
    const third: number = signedTriangleArea2(a, b, layAt) / whole;
    const first: number = 1 - second - third;
    anchors?.push({ cell, shares: [first, second, third] });
    const laid: number[] = flat.slice();
    laid[offset + 1] =
      first * relief.heights[0]! +
      second * relief.heights[1]! +
      third * relief.heights[2]!;
    if (shading >= 0) {
      layNormal
        .copy(relief.normals[0]!)
        .multiplyScalar(first)
        .addScaledVector(relief.normals[1]!, second)
        .addScaledVector(relief.normals[2]!, third)
        .normalize();
      laid[normalAt] = layNormal.x;
      laid[normalAt + 1] = layNormal.y;
      laid[normalAt + 2] = layNormal.z;
    }
    return laid;
  }
  const out: number[][] = names.map((): number[] => []);
  function emit(v: number[]): void {
    let at: number = 0;
    for (let slot: number = 0; slot < sizes.length; ++slot) {
      const size: number = sizes[slot]!;
      const dst: number[] = out[slot]!;
      for (let k: number = 0; k < size; ++k) dst.push(v[at + k]!);
      at += size;
    }
  }

  const { tree, cells } = clip;
  const hits: number[] = [];

  function clipAgainstEdge(
    polygon: number[][],
    px: number,
    py: number,
    qx: number,
    qy: number,
  ): number[][] {
    const len: number = polygon.length;
    if (len === 0) return polygon;
    const dx: number = qx - px;
    const dy: number = qy - py;
    const next: number[][] = [];
    for (let i: number = 0; i < len; ++i) {
      const current: number[] = polygon[i]!;
      const following: number[] = polygon[i + 1 === len ? 0 : i + 1]!;
      const s: number = dx * (z(current) - py) - dy * (x(current) - px);
      const e: number = dx * (z(following) - py) - dy * (x(following) - px);
      if (s >= 0) next.push(current);
      if (s >= 0 !== e >= 0) {
        const f: number = s / (s - e);
        const interp: number[] = new Array<number>(stride);
        for (let k: number = 0; k < stride; ++k)
          interp[k] = current[k]! + (following[k]! - current[k]!) * f;
        next.push(interp);
      }
    }
    return next;
  }

  const index: ArrayLike<number> | null = geometry.getIndex()?.array ?? null;
  const count: number =
    index === null ? geometry.getAttribute("position").count : index.length;
  for (let t: number = 0; t + 2 < count; t += 3) {
    const v0: number[] = vertex(index === null ? t : index[t]!);
    const v1: number[] = vertex(index === null ? t + 1 : index[t + 1]!);
    const v2: number[] = vertex(index === null ? t + 2 : index[t + 2]!);
    const triangle: number[][] = [v0, v1, v2];
    // A fanned piece must turn as its triangle turns; a piece that does not,
    // left where a clip edge runs along the triangle, has no area to paint.
    const facing: number = Math.sign(turn(v0, v1, v2));
    const lowX: number = Math.min(x(v0), x(v1), x(v2));
    const highX: number = Math.max(x(v0), x(v1), x(v2));
    const lowZ: number = Math.min(z(v0), z(v1), z(v2));
    const highZ: number = Math.max(z(v0), z(v1), z(v2));
    function overlaps(low: number[], high: number[]): boolean {
      return low[0]! <= highX && high[0]! >= lowX && low[2]! <= highZ && high[2]! >= lowZ;
    }
    function collect(node: IAutoMovieMeshQueryHierarchy<ISurfaceClip.IEntry>): void {
      if (!overlaps(node.low, node.high)) return;
      if (node.type === "branch") {
        collect(node.left);
        collect(node.right);
      } else {
        for (const entry of node.triangles)
          if (overlaps(entry.low, entry.high)) hits.push(entry.index);
      }
    }
    // A background quad usually spans the entire index. Its cells are
    // already in draw order, so skip both the walk and the sort.
    const whole: boolean = lowX <= tree.low[0]! && highX >= tree.high[0]! &&
      lowZ <= tree.low[2]! && highZ >= tree.high[2]!;
    if (!whole) {
      hits.length = 0;
      collect(tree);
      hits.sort((a, b): number => a - b);
    }
    const length: number = whole ? cells.length : hits.length;
    for (let ci: number = 0; ci < length; ++ci) {
      const cell: ISurfaceOutlineCell = cells[whole ? ci : hits[ci]!]!;
      let polygon: number[][] = clipAgainstEdge(
        triangle,
        cell.a.x,
        cell.a.y,
        cell.b.x,
        cell.b.y,
      );
      polygon = clipAgainstEdge(
        polygon,
        cell.b.x,
        cell.b.y,
        cell.c.x,
        cell.c.y,
      );
      polygon = clipAgainstEdge(
        polygon,
        cell.c.x,
        cell.c.y,
        cell.a.x,
        cell.a.y,
      );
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
