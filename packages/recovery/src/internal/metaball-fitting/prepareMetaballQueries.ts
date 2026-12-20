import {
  AutoMovieGeometryMeshQueryHierarchyOperations,
  AutoMovieGeometrySolidVector as V,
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
): Pick<IMetaballSurface, "distance" | "ray" | "inside" | "diameter" | "low" | "high"> {
  interface IEntry extends IAutoMovieMeshQueryHierarchy.IEntry {
    face: IMetaballFace;
    a: Point;
    b: Point;
    c: Point;
    normal: Point;
    ab: Point;
    bc: Point;
    ca: Point;
    ab2: number;
    bc2: number;
    ca2: number;
  }
  type INode = IAutoMovieMeshQueryHierarchy<IEntry>;
  const entries: IEntry[] = faces.map((face: IMetaballFace): IEntry => {
    const a: Point = [...face.a];
    const b: Point = [...face.b];
    const c: Point = [...face.c];
    const ab: Point = V.sub(b, a);
    const bc: Point = V.sub(c, b);
    const ca: Point = V.sub(a, c);
    return {
      face,
      a,
      b,
      c,
      normal: [...face.normal],
      ab,
      bc,
      ca,
      ab2: V.dot(ab, ab),
      bc2: V.dot(bc, bc),
      ca2: V.dot(ca, ca),
      centre: face.centroid,
      low: a.map((x: number, d: number): number => Math.min(x, b[d]!, c[d]!)),
      high: a.map((x: number, d: number): number => Math.max(x, b[d]!, c[d]!)),
    };
  });
  // The tree sorts its input. Keep solid-angle additions in original face order.
  const root: INode = AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(
    entries.slice(),
  );
  const diameter: number = Math.hypot(...root.high.map(
    (x: number, d: number): number => x - root.low[d]!,
  ));
  const slack: number = 64 * Number.EPSILON * diameter * diameter;
  function side(a: Point, direction: Point, p: Point, n: Point): number {
    return V.dot(V.cross(direction, V.sub(p, a)), n);
  }
  function projects(f: IEntry, p: Point, tolerance: number): boolean {
    return side(f.a, f.ab, p, f.normal) >= -tolerance &&
      side(f.b, f.bc, p, f.normal) >= -tolerance &&
      side(f.c, f.ca, p, f.normal) >= -tolerance;
  }
  function edge(p: Point, a: Point, ab: Point, squared: number): number {
    const ap: Point = V.sub(p, a);
    const t: number = Math.max(0, Math.min(1, V.dot(ap, ab) / squared));
    const delta: Point = V.sub(ap, V.scale(ab, t));
    return V.dot(delta, delta);
  }
  function distance(p: Point): number {
    let best: number = Infinity;
    function bound(node: INode): number {
      let sum: number = 0;
      for (let d: number = 0; d < 3; ++d) {
        const gap: number = Math.max(
          0,
          node.low[d]! - p[d]!,
          p[d]! - node.high[d]!,
        );
        sum += gap * gap;
      }
      return sum;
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
      for (const f of node.triangles) {
        const plane: number = V.dot(f.normal, V.sub(p, f.a));
        if (plane * plane >= best) continue;
        best = projects(f, p, 0) ? plane * plane : Math.min(
          best, edge(p, f.a, f.ab, f.ab2), edge(p, f.b, f.bc, f.bc2), edge(p, f.c, f.ca, f.ca2),
        );
      }
    }
    visit(root);
    return Math.sqrt(best);
  }
  function ray(face: IMetaballFace, direction: Point): number {
    const origin: Point = face.centroid;
    let best: number = Infinity;
    function visit(node: INode): void {
      let near: number = 0;
      let far: number = best;
      for (let d: number = 0; d < 3; ++d) {
        const v: number = direction[d]!;
        const lo: number = node.low[d]! - origin[d]!;
        const hi: number = node.high[d]! - origin[d]!;
        if (v === 0) {
          if (lo > 0 || hi < 0) return;
        } else {
          near = Math.max(near, (v > 0 ? lo : hi) / v);
          far = Math.min(far, (v > 0 ? hi : lo) / v);
          if (near > far) return;
        }
      }
      if (node.type === "branch") {
        visit(node.left);
        visit(node.right);
        return;
      }
      for (const f of node.triangles) {
        if (f.face === face) continue;
        const dot: number = V.dot(f.normal, direction);
        if (dot === 0) continue;
        const t: number = V.dot(f.normal, V.sub(f.a, origin)) / dot;
        if (
          t > 0 &&
          t < best &&
          projects(f, V.add(origin, V.scale(direction, t)), slack)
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
    let angle: number = 0;
    for (const face of entries) {
      const a: Point = V.sub(face.a, p);
      const b: Point = V.sub(face.b, p);
      const c: Point = V.sub(face.c, p);
      const x: number = V.norm(a);
      const y: number = V.norm(b);
      const z: number = V.norm(c);
      angle += 2 * Math.atan2(V.dot(a, V.cross(b, c)),
        x * y * z + V.dot(a, b) * z + V.dot(b, c) * x + V.dot(c, a) * y);
    }
    return angle > 2 * Math.PI;
  }
  return { distance, ray, inside, diameter, low: root.low, high: root.high };
}
