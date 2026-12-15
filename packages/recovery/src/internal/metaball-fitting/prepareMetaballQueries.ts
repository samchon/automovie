import { AutoMovieCoreGeometry, AutoMovieCoreSolidVector as V } from "@automovie/core";
import type {
  AutoMovieVector3Tuple as Point,
  IAutoMovieMeshQueryHierarchy,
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
  }
  type INode = IAutoMovieMeshQueryHierarchy<IEntry>;
  const root: INode = AutoMovieCoreGeometry.buildMeshQueryHierarchy(
    faces.map((face): IEntry => ({
      face, centre: face.centroid,
      low: face.a.map((x, d) => Math.min(x, face.b[d]!, face.c[d]!)),
      high: face.a.map((x, d) => Math.max(x, face.b[d]!, face.c[d]!)),
    })),
  );
  const diameter: number = Math.hypot(...root.high.map((x, d) => x - root.low[d]!));
  function side(a: Point, b: Point, p: Point, n: Point): number {
    return V.dot(V.cross(V.sub(b, a), V.sub(p, a)), n);
  }
  function projects(f: IMetaballFace, p: Point, slack: number): boolean {
    return side(f.a, f.b, p, f.normal) >= -slack &&
      side(f.b, f.c, p, f.normal) >= -slack &&
      side(f.c, f.a, p, f.normal) >= -slack;
  }
  function edge(p: Point, a: Point, b: Point): number {
    const ab: Point = V.sub(b, a);
    const ap: Point = V.sub(p, a);
    const t: number = Math.max(0, Math.min(1, V.dot(ap, ab) / V.dot(ab, ab)));
    const delta: Point = V.sub(ap, V.scale(ab, t));
    return V.dot(delta, delta);
  }
  function distance(p: Point): number {
    let best: number = Infinity;
    function bound(node: INode): number {
      let sum: number = 0;
      for (let d: number = 0; d < 3; ++d) {
        const gap: number = Math.max(0, node.low[d]! - p[d]!, p[d]! - node.high[d]!);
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
      for (const { face: f } of node.triangles) {
        const plane: number = V.dot(f.normal, V.sub(p, f.a));
        if (plane * plane >= best) continue;
        best = projects(f, p, 0) ? plane * plane : Math.min(
          best, edge(p, f.a, f.b), edge(p, f.b, f.c), edge(p, f.c, f.a),
        );
      }
    }
    visit(root);
    return Math.sqrt(best);
  }
  function ray(face: IMetaballFace, direction: Point): number {
    const origin: Point = face.centroid;
    let best: number = Infinity;
    // Allow roundoff at a common edge in the projected area determinant.
    const slack: number = 64 * Number.EPSILON * diameter * diameter;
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
      for (const { face: f } of node.triangles) {
        if (f === face) continue;
        const dot: number = V.dot(f.normal, direction);
        if (dot === 0) continue;
        const t: number = V.dot(f.normal, V.sub(f.a, origin)) / dot;
        if (t > 0 && t < best && projects(f, V.add(origin, V.scale(direction, t)), slack))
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
    for (const face of faces) {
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
