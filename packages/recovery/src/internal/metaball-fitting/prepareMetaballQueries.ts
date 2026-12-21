import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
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
): Pick<IMetaballSurface, "distance" | "ray" | "inside" | "diameter" | "low" | "high"> {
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
  const diameter: number = Math.hypot(
    root.high[0]! - root.low[0]!,
    root.high[1]! - root.low[1]!,
    root.high[2]! - root.low[2]!,
  );
  const slack: number = 64 * Number.EPSILON * diameter * diameter;
  function side(
    ax: number,
    ay: number,
    az: number,
    dx: number,
    dy: number,
    dz: number,
    px: number,
    py: number,
    pz: number,
    nx: number,
    ny: number,
    nz: number,
  ): number {
    const ux: number = px - ax;
    const uy: number = py - ay;
    const uz: number = pz - az;
    return (
      (dy * uz - dz * uy) * nx +
      (dz * ux - dx * uz) * ny +
      (dx * uy - dy * ux) * nz
    );
  }
  function projects(
    f: IEntry,
    px: number,
    py: number,
    pz: number,
    tolerance: number,
  ): boolean {
    return (
      side(f.ax, f.ay, f.az, f.abx, f.aby, f.abz, px, py, pz, f.nx, f.ny, f.nz) >= -tolerance &&
      side(f.bx, f.by, f.bz, f.bcx, f.bcy, f.bcz, px, py, pz, f.nx, f.ny, f.nz) >= -tolerance &&
      side(f.cx, f.cy, f.cz, f.cax, f.cay, f.caz, px, py, pz, f.nx, f.ny, f.nz) >= -tolerance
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
  function distance(p: Point): number {
    const px: number = p[0];
    const py: number = p[1];
    const pz: number = p[2];
    let best: number = Infinity;
    function bound(node: INode): number {
      const gx: number = Math.max(0, node.low[0]! - px, px - node.high[0]!);
      const gy: number = Math.max(0, node.low[1]! - py, py - node.high[1]!);
      const gz: number = Math.max(0, node.low[2]! - pz, pz - node.high[2]!);
      return gx * gx + gy * gy + gz * gz;
    }
    function visit(node: INode): void {
      if (node.type === "branch") {
        const a: INode = node.left;
        const b: INode = node.right;
        const x: number = bound(a);
        const y: number = bound(b);
        if (Math.min(x, y) < best) visit(x <= y ? a : b);
        if (Math.max(x, y) < best) visit(x <= y ? b : a);
        return;
      }
      const triangles: readonly IEntry[] = node.triangles;
      for (let i: number = 0; i < triangles.length; ++i) {
        const f: IEntry = triangles[i]!;
        const plane: number =
          f.nx * (px - f.ax) + f.ny * (py - f.ay) + f.nz * (pz - f.az);
        const plane2: number = plane * plane;
        if (plane2 >= best) continue;
        if (projects(f, px, py, pz, 0)) {
          best = plane2;
        } else {
          const e0: number = edge(px, py, pz, f.ax, f.ay, f.az, f.abx, f.aby, f.abz, f.ab2);
          if (e0 < best) best = e0;
          const e1: number = edge(px, py, pz, f.bx, f.by, f.bz, f.bcx, f.bcy, f.bcz, f.bc2);
          if (e1 < best) best = e1;
          const e2: number = edge(px, py, pz, f.cx, f.cy, f.cz, f.cax, f.cay, f.caz, f.ca2);
          if (e2 < best) best = e2;
        }
      }
    }
    visit(root);
    return Math.sqrt(best);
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
    function visit(node: INode): void {
      let near: number = 0;
      let far: number = best;
      const lo0: number = node.low[0]! - ox;
      const hi0: number = node.high[0]! - ox;
      if (dx === 0) {
        if (lo0 > 0 || hi0 < 0) return;
      } else {
        near = Math.max(near, (dx > 0 ? lo0 : hi0) / dx);
        far = Math.min(far, (dx > 0 ? hi0 : lo0) / dx);
        if (near > far) return;
      }
      const lo1: number = node.low[1]! - oy;
      const hi1: number = node.high[1]! - oy;
      if (dy === 0) {
        if (lo1 > 0 || hi1 < 0) return;
      } else {
        near = Math.max(near, (dy > 0 ? lo1 : hi1) / dy);
        far = Math.min(far, (dy > 0 ? hi1 : lo1) / dy);
        if (near > far) return;
      }
      const lo2: number = node.low[2]! - oz;
      const hi2: number = node.high[2]! - oz;
      if (dz === 0) {
        if (lo2 > 0 || hi2 < 0) return;
      } else {
        near = Math.max(near, (dz > 0 ? lo2 : hi2) / dz);
        far = Math.min(far, (dz > 0 ? hi2 : lo2) / dz);
        if (near > far) return;
      }
      if (node.type === "branch") {
        visit(node.left);
        visit(node.right);
        return;
      }
      const triangles: readonly IEntry[] = node.triangles;
      for (let i: number = 0; i < triangles.length; ++i) {
        const f: IEntry = triangles[i]!;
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
    visit(root);
    return best;
  }
  // Van Oosterom and Strackee (1983). One outward shell subtends 4π
  // steradians inside and zero outside. Reject boundary seeds separately.
  function inside(p: Point): boolean {
    const px: number = p[0];
    const py: number = p[1];
    const pz: number = p[2];
    let angle: number = 0;
    for (let i: number = 0; i < entries.length; ++i) {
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
      const x: number = Math.hypot(ax, ay, az);
      const y: number = Math.hypot(bx, by, bz);
      const z: number = Math.hypot(cx, cy, cz);
      const num: number =
        ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx);
      const den: number =
        x * y * z +
        (ax * bx + ay * by + az * bz) * z +
        (bx * cx + by * cy + bz * cz) * x +
        (cx * ax + cy * ay + cz * az) * y;
      angle += 2 * Math.atan2(num, den);
    }
    return angle > 2 * Math.PI;
  }
  return { distance, ray, inside, diameter, low: root.low, high: root.high };
}
