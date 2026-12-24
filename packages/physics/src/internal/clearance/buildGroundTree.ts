import { AutoMovieGeometryPrimitiveMeshingOperations } from "@automovie/geometry";
import type { IAutoMovieEnvironmentGroundGeometry, IAutoMovieEnvironmentPlanPoint, IAutoMovieHeightRule, IAutoMovieTessellation, IAutoMovieVector3 } from "@automovie/interface";

import { buildSurfaceTree } from "./buildSurfaceTree";

/** Share of the greatest coordinate within which a corner lies on the rim: rounding with six digits to spare. */
const RIM: number = 1e-9;

/**
 * Build the search tree of a ground that is no plane, in world metres.
 *
 * Its face is drawn in triangles, and below each edge of the rim a wall falls straight
 * down. The walls end below the lowest place of the face by the width of the ground.
 * {@link sinkGroundFloor} lengthens them for a solid that lies deeper.
 *
 * Between the triangles and the rule there is a height that the tree states. In a cell
 * of a height grid the rule less the triangles has no greatest value inside, because it
 * bends up along one diagonal and down along the other. So it is greatest on an edge,
 * by a quarter of the difference between the sums of opposite corners. A graded rule
 * states its own.
 *
 * @returns `null` when the face does not cover the whole boundary.
 * @throws {Error} If the tolerance of a graded rule takes too many triangles.
 */
export function buildGroundTree({ rule, boundary, holes }: IAutoMovieEnvironmentGroundGeometry): Float64Array | null {
  const drawn: IAutoMovieTessellation | null = AutoMovieGeometryPrimitiveMeshingOperations.tessellateSurface({
    id: "ground", kind: "ground", polygon: lay(boundary), holes: holes.map(lay), height: rule,
  });
  if (drawn === null) return null;
  const { positions, indices } = drawn;
  const corners: number[] = [];
  let area: number = 0;
  for (let at: number = 0; at < indices.length; at += 3) {
    const [a, b, c]: readonly [number, number, number] = [3 * indices[at]!, 3 * indices[at + 1]!, 3 * indices[at + 2]!];
    // Twice the area over the plan, above 0 when the triangle looks up.
    const up: number =
      (positions[b + 2]! - positions[a + 2]!) * (positions[c]! - positions[a]!) - (positions[b]! - positions[a]!) * (positions[c + 2]! - positions[a + 2]!);
    if (up === 0) continue;
    area += Math.abs(up) / 2;
    for (const corner of up > 0 ? [a, b, c] : [a, c, b]) corners.push(positions[corner]!, positions[corner + 1]!, positions[corner + 2]!);
  }
  let [low, size]: [number, number] = [Infinity, 0];
  const [least, most]: readonly [[number, number], [number, number]] = [[Infinity, Infinity], [-Infinity, -Infinity]];
  for (let at: number = 0; at < corners.length; at += 3) {
    low = Math.min(low, corners[at + 1]!);
    for (const axis of [0, 1] as const) {
      const value: number = corners[at + 2 * axis]!;
      size = Math.max(size, Math.abs(value));
      least[axis] = Math.min(least[axis], value);
      most[axis] = Math.max(most[axis], value);
    }
  }
  if (!(areaOf(boundary) - holes.reduce((sum, hole) => sum + areaOf(hole), 0) - area <= RIM * size * size)) return null;

  const floor: number = low - Math.max(most[0] - least[0], most[1] - least[1]);
  const rims: readonly (readonly [IAutoMovieEnvironmentPlanPoint, IAutoMovieEnvironmentPlanPoint])[] =
    [boundary, ...holes].flatMap((ring) => ring.map((from, corner) => [from, ring[(corner + 1) % ring.length]!] as const));
  const face: number = corners.length;
  for (let triangle: number = 0; triangle < face; triangle += 9)
    for (let side: number = 0; side < 3; ++side) {
      const from: number = triangle + 3 * side, to: number = triangle + 3 * ((side + 1) % 3);
      if (!rims.some((rim) => lies(from, rim) && lies(to, rim))) continue;
      const [px, py, pz]: readonly [number, number, number] = [corners[from]!, corners[from + 1]!, corners[from + 2]!];
      const [qx, qy, qz]: readonly [number, number, number] = [corners[to]!, corners[to + 1]!, corners[to + 2]!];
      corners.push(px, py, pz, px, floor, pz, qx, qy, qz, qx, qy, qz, px, floor, pz, qx, floor, qz);
    }
  const tree: Float64Array = buildSurfaceTree(Float64Array.from(corners));
  tree[5] = riseOf(rule);
  return tree;

  function lay(ring: readonly IAutoMovieEnvironmentPlanPoint[]): IAutoMovieVector3[] {
    return ring.map(({ x, z }) => ({ x, y: 0, z }));
  }
  function areaOf(ring: readonly IAutoMovieEnvironmentPlanPoint[]): number {
    const twice: number = ring.reduce((sum, { x, z }, corner) => {
      const next: IAutoMovieEnvironmentPlanPoint = ring[(corner + 1) % ring.length]!;
      return sum + (x - ring[0]!.x) * (next.z - ring[0]!.z) - (z - ring[0]!.z) * (next.x - ring[0]!.x);
    }, 0);
    return Math.abs(twice) / 2;
  }
  /** Whether a corner lies on an edge of the rim. */
  function lies(corner: number, [from, to]: readonly [IAutoMovieEnvironmentPlanPoint, IAutoMovieEnvironmentPlanPoint]): boolean {
    const [ex, ez, x, z]: readonly [number, number, number, number] = [to.x - from.x, to.z - from.z, corners[corner]! - from.x, corners[corner + 2]! - from.z];
    const square: number = ex * ex + ez * ez;
    const share: number = square === 0 ? 0 : Math.max(0, Math.min(1, (x * ex + z * ez) / square));
    return Math.hypot(x - share * ex, z - share * ez) <= RIM * size;
  }
  /** Greatest height between the rule and the triangles, metres. */
  function riseOf(height: IAutoMovieHeightRule): number {
    if (height.kind === "graded") return height.tolerance;
    if (height.kind !== "heightfield") return 0;
    const { columns, rows, samples } = height;
    let rise: number = 0;
    for (let row: number = 0; row + 1 < rows; ++row)
      for (let at: number = row * columns; at + 1 < (row + 1) * columns; ++at)
        rise = Math.max(rise, Math.abs(samples[at]! + samples[at + columns + 1]! - samples[at + 1]! - samples[at + columns]!) / 4);
    return rise;
  }
}
