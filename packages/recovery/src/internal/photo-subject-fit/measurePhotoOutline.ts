import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import type { IPhotoMeshEdge } from "./IPhotoMeshEdge";

/**
 * Measure how far every point of a photo's outline lies outside the model's
 * outline, in pixels and negative inside.
 *
 * The model's outline runs along the edges whose triangles all lie on one side
 * of them in the picture. A point is measured across the nearest such edge, so
 * the distance has a slope where it is zero.
 *
 * @param edges The edges of the surface.
 * @returns Null when the model shows no outline or lies behind the camera.
 */
export function measurePhotoOutline(
  camera: IPhotoSubjectView.ICamera,
  surface: NonNullable<IPhotoSubjectModel.IShape["surface"]>,
  edges: readonly IPhotoMeshEdge[],
  points: readonly Readonly<AutoMovieVector2Tuple>[],
): number[] | null {
  const { positions, indices } = surface;
  const vertexCount: number = Math.floor(positions.length / 3);
  const px: Float64Array = new Float64Array(vertexCount);
  const py: Float64Array = new Float64Array(vertexCount);

  if (camera.type === "parallel") {
    const r: readonly number[] = camera.rotation;
    const r0: number = r[0]!;
    const r1: number = r[1]!;
    const r2: number = r[2]!;
    const r3: number = r[3]!;
    const r4: number = r[4]!;
    const r5: number = r[5]!;
    const scale: number = camera.scale;
    const ox: number = camera.offset[0];
    const oy: number = camera.offset[1];
    for (let v: number = 0, i: number = 0; v < vertexCount; v++, i += 3) {
      const x: number = positions[i]!;
      const y: number = positions[i + 1]!;
      const z: number = positions[i + 2]!;
      px[v] = scale * (r0 * x + r1 * y + r2 * z) + ox;
      py[v] = scale * (r3 * x + r4 * y + r5 * z) + oy;
    }
  } else {
    const r: readonly number[] = camera.pose.rotation;
    const t: Readonly<[number, number, number]> = camera.pose.translation;
    const k: readonly number[] = camera.intrinsic;
    const r0: number = r[0]!;
    const r1: number = r[1]!;
    const r2: number = r[2]!;
    const r3: number = r[3]!;
    const r4: number = r[4]!;
    const r5: number = r[5]!;
    const r6: number = r[6]!;
    const r7: number = r[7]!;
    const r8: number = r[8]!;
    const tx: number = t[0];
    const ty: number = t[1];
    const tz: number = t[2];
    const k0: number = k[0]!;
    const k1: number = k[1]!;
    const k2: number = k[2]!;
    const k4: number = k[4]!;
    const k5: number = k[5]!;
    for (let v: number = 0, i: number = 0; v < vertexCount; v++, i += 3) {
      const x: number = positions[i]!;
      const y: number = positions[i + 1]!;
      const z: number = positions[i + 2]!;
      const depth: number = r6 * x + r7 * y + r8 * z + tz;
      // A trial camera whose depth overflowed fails the acceptance.
      const ahead: boolean = depth > 0;
      if (!ahead) return null;
      const a: number = (r0 * x + r1 * y + r2 * z + tx) / depth;
      const b: number = (r3 * x + r4 * y + r5 * z + ty) / depth;
      px[v] = k0 * a + k1 * b + k2;
      py[v] = k4 * b + k5;
    }
  }

  // Packed stride-6 rim segments: [ax, ay, dx, dy, length, side].
  const rims: Float64Array = new Float64Array(edges.length * 6);
  let rimCount: number = 0;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let totalLen: number = 0;

  for (let e: number = 0; e < edges.length; e++) {
    const { from, to, faces }: IPhotoMeshEdge = edges[e]!;
    const ax: number = px[from]!;
    const ay: number = py[from]!;
    const bx: number = px[to]!;
    const by: number = py[to]!;
    const length: number = AutoMovieGeometryMath.hypot(bx - ax, by - ay);
    if (length === 0) continue;
    const dx: number = (bx - ax) / length;
    const dy: number = (by - ay) / length;
    let left: boolean = false;
    let right: boolean = false;
    for (let f: number = 0; f < faces.length; f++) {
      const faceBase: number = 3 * faces[f]!;
      for (let k: number = 0; k < 3; k++) {
        const corner: number = indices[faceBase + k]!;
        if (corner === from || corner === to) continue;
        const across: number = (px[corner]! -
          ax) * dy -
          (py[corner]! -
          ay) * dx;
        if (across < 0) left = true;
        else if (across > 0) right = true;
      }
    }
    if (left === right) continue;
    const off: number = rimCount * 6;
    rims[off] = ax;
    rims[off + 1] = ay;
    rims[off + 2] = dx;
    rims[off + 3] = dy;
    rims[off + 4] = length;
    rims[off + 5] = right ? -1 : 1;
    rimCount++;
    totalLen += length;
    const segMinX: number = ax < bx ? ax : bx;
    const segMaxX: number = ax > bx ? ax : bx;
    const segMinY: number = ay < by ? ay : by;
    const segMaxY: number = ay > by ? ay : by;
    if (segMinX < minX) minX = segMinX;
    if (segMaxX > maxX) maxX = segMaxX;
    if (segMinY < minY) minY = segMinY;
    if (segMaxY > maxY) maxY = segMaxY;
  }
  if (rimCount === 0) return null;

  const results: number[] = new Array<number>(points.length);
  const spanX: number = maxX - minX;
  const spanY: number = maxY - minY;
  const spanMax: number = spanX > spanY ? spanX : spanY;

  // Detect overflow of rim bounding-box span before computing inverse cell size.
  if (rimCount > 24 && spanMax > 0 && spanMax !== Infinity) {
    // Build 2D uniform spatial grid over rim segment AABBs (zero per-query tuple allocations).
    const targetDim: number = Math.min(
      64,
      Math.max(4, Math.ceil(Math.sqrt(rimCount))),
    );
    const meanLen: number = totalLen / rimCount;
    const cellSize: number = Math.max(spanMax / targetDim, meanLen, 1e-6);
    const invCell: number = 1 / cellSize;
    const gridW: number = Math.min(
      64,
      Math.max(1, Math.floor(spanX * invCell) + 1),
    );
    const gridH: number = Math.min(
      64,
      Math.max(1, Math.floor(spanY * invCell) + 1),
    );
    const cellCount: number = gridW * gridH;
    const counts: Int32Array = new Int32Array(cellCount);

    for (let r: number = 0, off: number = 0; r < rimCount; r++, off += 6) {
      const ax: number = rims[off]!;
      const ay: number = rims[off + 1]!;
      const bx: number = ax + rims[off + 2]! * rims[off + 4]!;
      const by: number = ay + rims[off + 3]! * rims[off + 4]!;
      const gx0: number = Math.min(
        gridW - 1,
        Math.max(0, Math.floor(((ax < bx ? ax : bx) - minX) * invCell)),
      );
      const gx1: number = Math.min(
        gridW - 1,
        Math.max(0, Math.floor(((ax > bx ? ax : bx) - minX) * invCell)),
      );
      const gy0: number = Math.min(
        gridH - 1,
        Math.max(0, Math.floor(((ay < by ? ay : by) - minY) * invCell)),
      );
      const gy1: number = Math.min(
        gridH - 1,
        Math.max(0, Math.floor(((ay > by ? ay : by) - minY) * invCell)),
      );
      for (let gy: number = gy0; gy <= gy1; gy++) {
        const rowOff: number = gy * gridW;
        for (let gx: number = gx0; gx <= gx1; gx++)
          counts[rowOff + gx] = counts[rowOff + gx]! + 1;
      }
    }

    const starts: Int32Array = new Int32Array(cellCount + 1);
    for (let c: number = 0; c < cellCount; c++)
      starts[c + 1] = starts[c]! + counts[c]!;
    const entries: Int32Array = new Int32Array(starts[cellCount]!);
    const cursor: Int32Array = starts.slice(0, cellCount);

    for (let r: number = 0, off: number = 0; r < rimCount; r++, off += 6) {
      const ax: number = rims[off]!;
      const ay: number = rims[off + 1]!;
      const bx: number = ax + rims[off + 2]! * rims[off + 4]!;
      const by: number = ay + rims[off + 3]! * rims[off + 4]!;
      const gx0: number = Math.min(
        gridW - 1,
        Math.max(0, Math.floor(((ax < bx ? ax : bx) - minX) * invCell)),
      );
      const gx1: number = Math.min(
        gridW - 1,
        Math.max(0, Math.floor(((ax > bx ? ax : bx) - minX) * invCell)),
      );
      const gy0: number = Math.min(
        gridH - 1,
        Math.max(0, Math.floor(((ay < by ? ay : by) - minY) * invCell)),
      );
      const gy1: number = Math.min(
        gridH - 1,
        Math.max(0, Math.floor(((ay > by ? ay : by) - minY) * invCell)),
      );
      for (let gy: number = gy0; gy <= gy1; gy++) {
        const rowOff: number = gy * gridW;
        for (let gx: number = gx0; gx <= gx1; gx++) {
          const cell: number = rowOff + gx;
          const pos: number = cursor[cell]!;
          entries[pos] = r;
          cursor[cell] = pos + 1;
        }
      }
    }

    const visited: Int32Array = new Int32Array(rimCount);
    let stamp: number = 0;
    const maxGridDim: number = gridW > gridH ? gridW : gridH;
    let queryX: number = 0;
    let queryY: number = 0;
    let nearest: number = Infinity;
    let nearestRim: number = rimCount;
    let signed: number = 0;

    const visitCell = (gx: number, gy: number): void => {
      const cell: number = gy * gridW + gx;
      const begin: number = starts[cell]!;
      const end: number = starts[cell + 1]!;
      for (let i: number = begin; i < end; i++) {
        const r: number = entries[i]!;
        if (visited[r] === stamp) continue;
        visited[r] = stamp;
        const off: number = r * 6;
        const u: number = queryX - rims[off]!;
        const v: number = queryY - rims[off + 1]!;
        const dx: number = rims[off + 2]!;
        const dy: number = rims[off + 3]!;
        const length: number = rims[off + 4]!;
        const along: number = u * dx + v * dy;
        const across: number = u * dy - v * dx;
        const beyond: number =
          along < 0 ? along : along > length ? along - length : 0;
        const distance: number = across * across + beyond * beyond;
        if (distance < nearest || (distance === nearest && r < nearestRim)) {
          nearest = distance;
          nearestRim = r;
          signed = rims[off + 5]! * across;
        }
      }
    };

    for (let q: number = 0; q < points.length; q++) {
      queryX = points[q]![0];
      queryY = points[q]![1];
      stamp++;
      const cx: number = Math.min(
        gridW - 1,
        Math.max(0, Math.floor((queryX - minX) * invCell)),
      );
      const cy: number = Math.min(
        gridH - 1,
        Math.max(0, Math.floor((queryY - minY) * invCell)),
      );
      nearest = Infinity;
      nearestRim = rimCount;
      signed = 0;

      for (let ring: number = 0; ring <= maxGridDim; ring++) {
        if (ring > 0) {
          const x0: number = cx - ring;
          const x1: number = cx + ring;
          const y0: number = cy - ring;
          const y1: number = cy + ring;
          if (x0 < 0 && x1 >= gridW && y0 < 0 && y1 >= gridH) break;
          // Exact lower bound on squared distance from (queryX, queryY) to any cell on this ring.
          const distLeft: number =
            x0 >= 0
              ? Math.max(0, queryX - (minX + (x0 + 1) * cellSize))
              : Infinity;
          const distRight: number =
            x1 < gridW ? Math.max(0, minX + x1 * cellSize - queryX) : Infinity;
          const distBottom: number =
            y0 >= 0
              ? Math.max(0, queryY - (minY + (y0 + 1) * cellSize))
              : Infinity;
          const distTop: number =
            y1 < gridH ? Math.max(0, minY + y1 * cellSize - queryY) : Infinity;
          const minEdge: number = Math.min(
            distLeft,
            distRight,
            distBottom,
            distTop,
          );
          if (minEdge * minEdge > nearest) break;

          const clampedX0: number = Math.max(0, x0);
          const clampedX1: number = Math.min(gridW - 1, x1);
          if (y0 >= 0)
            for (let gx: number = clampedX0; gx <= clampedX1; gx++)
              visitCell(gx, y0);
          if (y1 < gridH)
            for (let gx: number = clampedX0; gx <= clampedX1; gx++)
              visitCell(gx, y1);
          const innerY0: number = Math.max(0, y0 + 1);
          const innerY1: number = Math.min(gridH - 1, y1 - 1);
          if (x0 >= 0)
            for (let gy: number = innerY0; gy <= innerY1; gy++)
              visitCell(x0, gy);
          if (x1 < gridW)
            for (let gy: number = innerY0; gy <= innerY1; gy++)
              visitCell(x1, gy);
        } else {
          visitCell(cx, cy);
        }
      }
      results[q] = signed;
    }
    return results;
  }

  // Direct flat scan when rim count is small or degenerate/overflowed span prevents grid partitioning.
  for (let q: number = 0; q < points.length; q++) {
    const x: number = points[q]![0];
    const y: number = points[q]![1];
    let nearest: number = Infinity;
    let signed: number = 0;
    for (let r: number = 0, off: number = 0; r < rimCount; r++, off += 6) {
      const u: number = x - rims[off]!;
      const v: number = y - rims[off + 1]!;
      const dx: number = rims[off + 2]!;
      const dy: number = rims[off + 3]!;
      const length: number = rims[off + 4]!;
      const along: number = u * dx + v * dy;
      const across: number = u * dy - v * dx;
      const beyond: number =
        along < 0 ? along : along > length ? along - length : 0;
      const distance: number = across * across + beyond * beyond;
      if (distance < nearest) {
        nearest = distance;
        signed = rims[off + 5]! * across;
      }
    }
    results[q] = signed;
  }
  return results;
}
