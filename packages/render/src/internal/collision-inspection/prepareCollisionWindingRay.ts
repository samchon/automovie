import type {
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieSpatialQueryEntry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";

/**
 * Prepare the signed intersection degree of a closed posed triangle chain.
 *
 * On a directed cycle away from the surface the oriented ray crossings sum to
 * its integer winding number. Vertices are welded by exact posed coordinates,
 * so the rest-space closure used to admit a drawn solid cannot admit this
 * faster classification on its own. A ray with an uncertain intersection
 * defers to the original winding sum.
 *
 * @param surface The posed triangle population and its world vertices.
 * @param hierarchy The same population's already prepared triangle boxes.
 * @returns An integer degree read, or undefined where no exact read applies.
 * @see {@link https://users.cs.utah.edu/~ladislav/jacobson13robust/jacobson13robust.pdf}
 */
export function prepareCollisionWindingRay(
  surface: ISurface,
  hierarchy: IHierarchy,
): ((point: IAutoMovieVector3) => number | undefined) | undefined {
  if (!hasDirectedCycle(surface)) return undefined;
  return (point: IAutoMovieVector3): number | undefined =>
    safeCoordinates(point)
      ? countCrossings(surface, hierarchy, point)
      : undefined;
}
type ISurface = Pick<
  AutoMovieRenderInspectionGeometry.ISurface,
  "triangles" | "values"
>;
type IHierarchy = IAutoMovieMeshQueryHierarchy<IAutoMovieSpatialQueryEntry>;

type ISign = -1 | 0 | 1;

function hasDirectedCycle({ triangles, values }: ISurface): boolean {
  if (triangles.length < 12) return false;
  const welds: Map<string, number> = new Map();
  const indices: Map<number, number> = new Map();
  const boundary: Map<string, number> = new Map();
  function weld(vertex: number): number | undefined {
    const cached: number | undefined = indices.get(vertex);
    if (cached !== undefined) return cached;
    const point: IAutoMovieVector3 = values[vertex]!;
    if (!safeCoordinates(point)) return undefined;
    const key: string = `${point.x},${point.y},${point.z}`;
    const id: number = welds.get(key) ?? welds.size;
    welds.set(key, id);
    indices.set(vertex, id);
    return id;
  }
  function edge(a: number, b: number): void {
    const key: string = a < b ? `${a},${b}` : `${b},${a}`;
    const winding: number = (boundary.get(key) ?? 0) + (a < b ? 1 : -1);
    if (winding === 0) boundary.delete(key);
    else boundary.set(key, winding);
  }
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number | undefined = weld(triangles[i]!);
    const b: number | undefined = weld(triangles[i + 1]!);
    const c: number | undefined = weld(triangles[i + 2]!);
    if (a === undefined || b === undefined || c === undefined) return false;
    if (a === b || b === c || c === a) return false;
    edge(a, b);
    edge(b, c);
    edge(c, a);
  }
  return boundary.size === 0;
}

function countCrossings(
  surface: ISurface,
  node: IHierarchy,
  point: IAutoMovieVector3,
): number | undefined {
  if (!canCross(node, point)) return 0;
  if (node.type === "branch") {
    const left: number | undefined = countCrossings(surface, node.left, point);
    if (left === undefined) return undefined;
    const right: number | undefined = countCrossings(
      surface,
      node.right,
      point,
    );
    return right === undefined ? undefined : left + right;
  }
  const { triangles, values } = surface;
  let winding: number = 0;
  for (const entry of node.triangles) {
    if (!canCross(entry, point)) continue;
    const i: number = 3 * entry.ordinal;
    const sign: ISign | undefined = crossing(
      values[triangles[i]!]!,
      values[triangles[i + 1]!]!,
      values[triangles[i + 2]!]!,
      point,
    );
    if (sign === undefined) return undefined;
    winding += sign;
  }
  return winding;
}

function canCross(
  { low, high }: Pick<IAutoMovieSpatialQueryEntry, "low" | "high">,
  point: IAutoMovieVector3,
): boolean {
  return (
    point.x <= high[0]! &&
    point.y >= low[1]! &&
    point.y <= high[1]! &&
    point.z >= low[2]! &&
    point.z <= high[2]!
  );
}

/**
 * Classify a positive X-axis ray crossing. The YZ edge determinants must
 * agree strictly for the projection to lie inside the triangle. Their sign
 * then gives the X normal's sign, and the translated plane determinant
 * decides whether the intersection lies ahead. A disagreement misses the
 * triangle; an uncertified edge or plane sign defers.
 *
 * The magnitude filter exceeds Shewchuk's first error bounds for orient2d
 * and orient3d. Nonzero subnormal edge products are excluded so a lost term
 * cannot pass the filter after multiplication by an X component.
 *
 * @see {@link https://www.cs.cmu.edu/~quake/robust.html}
 */
function crossing(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  point: IAutoMovieVector3,
): ISign | undefined {
  const ay: number = a.y - point.y;
  const az: number = a.z - point.z;
  const by: number = b.y - point.y;
  const bz: number = b.z - point.z;
  const cy: number = c.y - point.y;
  const cz: number = c.z - point.z;
  const abLeft: number = ay * bz;
  const abRight: number = az * by;
  const bcLeft: number = by * cz;
  const bcRight: number = bz * cy;
  const caLeft: number = cy * az;
  const caRight: number = cz * ay;
  if (
    !normalProduct(abLeft, ay, bz) ||
    !normalProduct(abRight, az, by) ||
    !normalProduct(bcLeft, by, cz) ||
    !normalProduct(bcRight, bz, cy) ||
    !normalProduct(caLeft, cy, az) ||
    !normalProduct(caRight, cz, ay)
  )
    return undefined;
  const ab: number = abLeft - abRight;
  const bc: number = bcLeft - bcRight;
  const ca: number = caLeft - caRight;
  const boundAB: number = Math.abs(abLeft) + Math.abs(abRight);
  const boundBC: number = Math.abs(bcLeft) + Math.abs(bcRight);
  const boundCA: number = Math.abs(caLeft) + Math.abs(caRight);
  const sAB: ISign = certifiedSign(ab, boundAB);
  const sBC: ISign = certifiedSign(bc, boundBC);
  const sCA: ISign = certifiedSign(ca, boundCA);
  if (Math.min(sAB, sBC, sCA) < 0 && Math.max(sAB, sBC, sCA) > 0) return 0;
  if (sAB === 0 || sBC === 0 || sCA === 0) return undefined;
  const ax: number = a.x - point.x;
  const bx: number = b.x - point.x;
  const cx: number = c.x - point.x;
  const sPlane: ISign = certifiedSign(
    ax * bc + bx * ca + cx * ab,
    Math.abs(ax) * boundBC + Math.abs(bx) * boundCA + Math.abs(cx) * boundAB,
  );
  return sPlane === 0 ? undefined : sPlane === sAB ? sAB : 0;
}

function normalProduct(product: number, a: number, b: number): boolean {
  return a === 0 || b === 0 || Math.abs(product) >= 2 ** -1022;
}

function certifiedSign(determinant: number, magnitude: number): ISign {
  // Keep the error-bound multiplication normal and leave ample headroom above
  // the orientation filters' 3u and 7u leading terms (u = EPSILON / 2).
  return magnitude >= 2 ** -970 &&
    Math.abs(determinant) > 16 * Number.EPSILON * magnitude
    ? determinant < 0
      ? -1
      : 1
    : 0;
}

function safeCoordinates(point: IAutoMovieVector3): boolean {
  // Leave room for differences, determinant products and quartic distance
  // intermediates in the original nearest-triangle routine.
  const limit: number = 2 ** 240;
  return (
    Math.abs(point.x) <= limit &&
    Math.abs(point.y) <= limit &&
    Math.abs(point.z) <= limit
  );
}
