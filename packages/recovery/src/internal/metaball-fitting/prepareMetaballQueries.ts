import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshQueryHierarchyOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMeshQueryHierarchy,
  AutoMovieVector3Tuple as Point,
} from "@automovie/interface";

import type { IMetaballFace } from "./IMetaballFace";
import type { IMetaballSurface } from "./IMetaballSurface";

/**
 * Median AABB tree with squared-distance and ray-slab pruning.
 *
 * Use the face and edge regions of Ericson, Real-Time Collision Detection,
 * §§5.1.5 and 5.3.3. The three oriented half spaces accept a projection
 * exactly when it lies in the triangle. Outside, minimize on its boundary.
 */
export function prepareMetaballQueries(
  faces: IMetaballFace[],
): Pick<IMetaballSurface, "distance" | "nearest" | "ray" | "inside" | "diameter" | "low" | "high"> {
  interface IEntry extends IAutoMovieMeshQueryHierarchy.IEntry {
    face: IMetaballFace;
    ax: number;
    ay: number;
    az: number;
    bx: number;
    by: number;
    bz: number;
    cx: number;
    cy: number;
    cz: number;
    nx: number;
    ny: number;
    nz: number;
    abx: number;
    aby: number;
    abz: number;
    bcx: number;
    bcy: number;
    bcz: number;
    cax: number;
    cay: number;
    caz: number;
    ab2: number;
    bc2: number;
    ca2: number;
  }
  type INode = IAutoMovieMeshQueryHierarchy<IEntry>;
  const entries: IEntry[] = faces.map((face: IMetaballFace): IEntry => {
    const a: Point = face.a;
    const b: Point = face.b;
    const c: Point = face.c;
    const normal: Point = face.normal;
    const ax: number = a[0];
    const ay: number = a[1];
    const az: number = a[2];
    const bx: number = b[0];
    const by: number = b[1];
    const bz: number = b[2];
    const cx: number = c[0];
    const cy: number = c[1];
    const cz: number = c[2];
    const abx: number = bx - ax;
    const aby: number = by - ay;
    const abz: number = bz - az;
    const bcx: number = cx - bx;
    const bcy: number = cy - by;
    const bcz: number = cz - bz;
    const cax: number = ax - cx;
    const cay: number = ay - cy;
    const caz: number = az - cz;
    return {
      face,
      ax,
      ay,
      az,
      bx,
      by,
      bz,
      cx,
      cy,
      cz,
      nx: normal[0],
      ny: normal[1],
      nz: normal[2],
      abx,
      aby,
      abz,
      bcx,
      bcy,
      bcz,
      cax,
      cay,
      caz,
      ab2: abx * abx + aby * aby + abz * abz,
      bc2: bcx * bcx + bcy * bcy + bcz * bcz,
      ca2: cax * cax + cay * cay + caz * caz,
      centre: face.centroid,
      low: [Math.min(ax, bx, cx), Math.min(ay, by, cy), Math.min(az, bz, cz)],
      high: [Math.max(ax, bx, cx), Math.max(ay, by, cy), Math.max(az, bz, cz)],
    };
  });
  // The tree sorts its input. Keep solid-angle additions in original face order.
  const root: INode = AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(
    entries.slice(),
  );
  const rLo0: number = root.low[0]!;
  const rLo1: number = root.low[1]!;
  const rLo2: number = root.low[2]!;
  const rHi0: number = root.high[0]!;
  const rHi1: number = root.high[1]!;
  const rHi2: number = root.high[2]!;
  const diameter: number = AutoMovieGeometryMath.hypot(
    rHi0 - rLo0,
    rHi1 - rLo1,
    rHi2 - rLo2,
  );
  const slack: number = 64 * Number.EPSILON * diameter * diameter;

  // Flatten BVH into preorder typed arrays once so distance/ray queries run
  // iteratively with zero per-call closure allocations.
  function countNodes(node: INode): number {
    return node.type === "branch"
      ? 1 + countNodes(node.left) + countNodes(node.right)
      : 1;
  }
  const nodeTotal: number = countNodes(root);
  const nodeBounds: Float64Array = new Float64Array(6 * nodeTotal);
  const nodeLeft: Int32Array = new Int32Array(nodeTotal);
  const nodeRight: Int32Array = new Int32Array(nodeTotal);
  const nodeStart: Int32Array = new Int32Array(nodeTotal);
  const nodeCount: Int32Array = new Int32Array(nodeTotal);
  const leafEntries: IEntry[] = new Array<IEntry>(entries.length);
  let writeNode: number = 0;
  let writeLeaf: number = 0;
  function flatten(node: INode): number {
    const id: number = writeNode++;
    const bo: number = 6 * id;
    nodeBounds[bo] = node.low[0]!;
    nodeBounds[bo + 1] = node.low[1]!;
    nodeBounds[bo + 2] = node.low[2]!;
    nodeBounds[bo + 3] = node.high[0]!;
    nodeBounds[bo + 4] = node.high[1]!;
    nodeBounds[bo + 5] = node.high[2]!;
    if (node.type === "branch") {
      nodeCount[id] = 0;
      nodeLeft[id] = flatten(node.left);
      nodeRight[id] = flatten(node.right);
    } else {
      const tris: readonly IEntry[] = node.triangles;
      nodeStart[id] = writeLeaf;
      nodeCount[id] = tris.length;
      nodeLeft[id] = -1;
      nodeRight[id] = -1;
      for (let i: number = 0; i < tris.length; ++i)
        leafEntries[writeLeaf++] = tris[i]!;
    }
    return id;
  }
  flatten(root);
  let stackNode: Int32Array = new Int32Array(64);
  let stackDist: Float64Array = new Float64Array(64);
  function ensureStack(need: number): void {
    if (need <= stackNode.length) return;
    let next: number = stackNode.length * 2;
    while (next < need) next *= 2;
    const nn: Int32Array = new Int32Array(next);
    nn.set(stackNode);
    stackNode = nn;
    const nd: Float64Array = new Float64Array(next);
    nd.set(stackDist);
    stackDist = nd;
  }

  function projects(
    f: IEntry,
    px: number,
    py: number,
    pz: number,
    tolerance: number,
  ): boolean {
    const nx: number = f.nx;
    const ny: number = f.ny;
    const nz: number = f.nz;
    let ux: number = px - f.ax;
    let uy: number = py - f.ay;
    let uz: number = pz - f.az;
    if (
      (f.aby * uz - f.abz * uy) * nx +
        (f.abz * ux - f.abx * uz) * ny +
        (f.abx * uy - f.aby * ux) * nz <
      -tolerance
    )
      return false;
    ux = px - f.bx;
    uy = py - f.by;
    uz = pz - f.bz;
    if (
      (f.bcy * uz - f.bcz * uy) * nx +
        (f.bcz * ux - f.bcx * uz) * ny +
        (f.bcx * uy - f.bcy * ux) * nz <
      -tolerance
    )
      return false;
    ux = px - f.cx;
    uy = py - f.cy;
    uz = pz - f.cz;
    return (
      (f.cay * uz - f.caz * uy) * nx +
        (f.caz * ux - f.cax * uz) * ny +
        (f.cax * uy - f.cay * ux) * nz >=
      -tolerance
    );
  }
  function edge(
    px: number,
    py: number,
    pz: number,
    ax: number,
    ay: number,
    az: number,
    abx: number,
    aby: number,
    abz: number,
    squared: number,
  ): number {
    const apx: number = px - ax;
    const apy: number = py - ay;
    const apz: number = pz - az;
    const t: number = Math.max(
      0,
      Math.min(1, (apx * abx + apy * aby + apz * abz) / squared),
    );
    const rx: number = apx - abx * t;
    const ry: number = apy - aby * t;
    const rz: number = apz - abz * t;
    return rx * rx + ry * ry + rz * rz;
  }
  // The triangle that the last distance was measured to.
  let winner: IEntry = leafEntries[0]!;
  function distance(p: Point): number {
    const px: number = p[0];
    const py: number = p[1];
    const pz: number = p[2];
    let best: number = Infinity;
    let top: number = 1;
    stackNode[0] = 0;
    stackDist[0] = 0;
    while (top > 0) {
      --top;
      if (stackDist[top]! >= best) continue;
      const id: number = stackNode[top]!;
      const count: number = nodeCount[id]!;
      if (count === 0) {
        const left: number = nodeLeft[id]!;
        const right: number = nodeRight[id]!;
        const lb: number = 6 * left;
        const lgx: number = Math.max(
          0,
          nodeBounds[lb]! - px,
          px - nodeBounds[lb + 3]!,
        );
        const lgy: number = Math.max(
          0,
          nodeBounds[lb + 1]! - py,
          py - nodeBounds[lb + 4]!,
        );
        const lgz: number = Math.max(
          0,
          nodeBounds[lb + 2]! - pz,
          pz - nodeBounds[lb + 5]!,
        );
        const dl: number = lgx * lgx + lgy * lgy + lgz * lgz;
        const rb: number = 6 * right;
        const rgx: number = Math.max(
          0,
          nodeBounds[rb]! - px,
          px - nodeBounds[rb + 3]!,
        );
        const rgy: number = Math.max(
          0,
          nodeBounds[rb + 1]! - py,
          py - nodeBounds[rb + 4]!,
        );
        const rgz: number = Math.max(
          0,
          nodeBounds[rb + 2]! - pz,
          pz - nodeBounds[rb + 5]!,
        );
        const dr: number = rgx * rgx + rgy * rgy + rgz * rgz;
        if (top + 2 > stackNode.length) ensureStack(top + 2);
        if (dl <= dr) {
          if (dr < best) {
            stackNode[top] = right;
            stackDist[top] = dr;
            ++top;
          }
          if (dl < best) {
            stackNode[top] = left;
            stackDist[top] = dl;
            ++top;
          }
        } else {
          if (dl < best) {
            stackNode[top] = left;
            stackDist[top] = dl;
            ++top;
          }
          if (dr < best) {
            stackNode[top] = right;
            stackDist[top] = dr;
            ++top;
          }
        }
        continue;
      }
      const start: number = nodeStart[id]!;
      const end: number = start + count;
      for (let i: number = start; i < end; ++i) {
        const f: IEntry = leafEntries[i]!;
        const plane: number =
          f.nx * (px - f.ax) + f.ny * (py - f.ay) + f.nz * (pz - f.az);
        const plane2: number = plane * plane;
        if (plane2 >= best) continue;
        const former: number = best;
        if (projects(f, px, py, pz, 0)) {
          best = plane2;
        } else {
          const e0: number = edge(
            px,
            py,
            pz,
            f.ax,
            f.ay,
            f.az,
            f.abx,
            f.aby,
            f.abz,
            f.ab2,
          );
          if (e0 < best) best = e0;
          const e1: number = edge(
            px,
            py,
            pz,
            f.bx,
            f.by,
            f.bz,
            f.bcx,
            f.bcy,
            f.bcz,
            f.bc2,
          );
          if (e1 < best) best = e1;
          const e2: number = edge(
            px,
            py,
            pz,
            f.cx,
            f.cy,
            f.cz,
            f.cax,
            f.cay,
            f.caz,
            f.ca2,
          );
          if (e2 < best) best = e2;
        }
        if (best < former) winner = f;
      }
    }
    return Math.sqrt(best);
  }
  const weights: Float64Array = new Float64Array(3);
  function nearest(p: Point): Point {
    distance(p);
    const { ax, ay, az, bx, by, bz, cx, cy, cz }: IEntry = winner;
    AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
      p[0],
      p[1],
      p[2],
      ax,
      ay,
      az,
      bx,
      by,
      bz,
      cx,
      cy,
      cz,
      weights,
    );
    const [u, v, w] = weights;
    return [
      ax * u! + bx * v! + cx * w!,
      ay * u! + by * v! + cy * w!,
      az * u! + bz * v! + cz * w!,
    ];
  }
  function ray(face: IMetaballFace, direction: Point): number {
    const origin: Point = face.centroid;
    const ox: number = origin[0];
    const oy: number = origin[1];
    const oz: number = origin[2];
    const dx: number = direction[0];
    const dy: number = direction[1];
    const dz: number = direction[2];
    let best: number = Infinity;
    let top: number = 1;
    stackNode[0] = 0;
    while (top > 0) {
      const id: number = stackNode[--top]!;
      const bo: number = 6 * id;
      let near: number = 0;
      let far: number = best;
      const lo0: number = nodeBounds[bo]! - ox;
      const hi0: number = nodeBounds[bo + 3]! - ox;
      if (dx === 0) {
        if (lo0 > 0 || hi0 < 0) continue;
      } else {
        const t0: number = (dx > 0 ? lo0 : hi0) / dx;
        const t1: number = (dx > 0 ? hi0 : lo0) / dx;
        if (t0 > near) near = t0;
        if (t1 < far) far = t1;
        if (near > far) continue;
      }
      const lo1: number = nodeBounds[bo + 1]! - oy;
      const hi1: number = nodeBounds[bo + 4]! - oy;
      if (dy === 0) {
        if (lo1 > 0 || hi1 < 0) continue;
      } else {
        const t0: number = (dy > 0 ? lo1 : hi1) / dy;
        const t1: number = (dy > 0 ? hi1 : lo1) / dy;
        if (t0 > near) near = t0;
        if (t1 < far) far = t1;
        if (near > far) continue;
      }
      const lo2: number = nodeBounds[bo + 2]! - oz;
      const hi2: number = nodeBounds[bo + 5]! - oz;
      if (dz === 0) {
        if (lo2 > 0 || hi2 < 0) continue;
      } else {
        const t0: number = (dz > 0 ? lo2 : hi2) / dz;
        const t1: number = (dz > 0 ? hi2 : lo2) / dz;
        if (t0 > near) near = t0;
        if (t1 < far) far = t1;
        if (near > far) continue;
      }
      const count: number = nodeCount[id]!;
      if (count === 0) {
        if (top + 2 > stackNode.length) ensureStack(top + 2);
        stackNode[top++] = nodeRight[id]!;
        stackNode[top++] = nodeLeft[id]!;
        continue;
      }
      const start: number = nodeStart[id]!;
      const end: number = start + count;
      for (let i: number = start; i < end; ++i) {
        const f: IEntry = leafEntries[i]!;
        if (f.face === face) continue;
        const dot: number = f.nx * dx + f.ny * dy + f.nz * dz;
        if (dot === 0) continue;
        const t: number =
          (f.nx * (f.ax - ox) + f.ny * (f.ay - oy) + f.nz * (f.az - oz)) / dot;
        if (
          t > 0 &&
          t < best &&
          projects(f, ox + dx * t, oy + dy * t, oz + dz * t, slack)
        )
          best = t;
      }
    }
    return best;
  }
  // Van Oosterom and Strackee (1983). One outward shell subtends 4π
  // steradians inside and zero outside. Reject boundary seeds separately.
  function inside(p: Point): boolean {
    const px: number = p[0];
    const py: number = p[1];
    const pz: number = p[2];
    if (
      px < rLo0 || px > rHi0 ||
      py < rLo1 || py > rHi1 ||
      pz < rLo2 || pz > rHi2
    )
      return false;
    let angle: number = 0;
    const count: number = entries.length;
    for (let i: number = 0; i < count; ++i) {
      const f: IEntry = entries[i]!;
      const ax: number = f.ax - px;
      const ay: number = f.ay - py;
      const az: number = f.az - pz;
      const bx: number = f.bx - px;
      const by: number = f.by - py;
      const bz: number = f.bz - pz;
      const cx: number = f.cx - px;
      const cy: number = f.cy - py;
      const cz: number = f.cz - pz;
      const x: number = AutoMovieGeometryMath.hypot(ax, ay, az);
      const y: number = AutoMovieGeometryMath.hypot(bx, by, bz);
      const z: number = AutoMovieGeometryMath.hypot(cx, cy, cz);
      const num: number =
        ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx);
      const den: number =
        x * y * z +
        (ax * bx + ay * by + az * bz) * z +
        (bx * cx + by * cy + bz * cz) * x +
        (cx * ax + cy * ay + cz * az) * y;
      angle += 2 * AutoMovieGeometryMath.atan2(num, den);
    }
    return angle > 2 * Math.PI;
  }
  return {
    distance,
    nearest,
    ray,
    inside,
    diameter,
    low: root.low,
    high: root.high,
  };
}
