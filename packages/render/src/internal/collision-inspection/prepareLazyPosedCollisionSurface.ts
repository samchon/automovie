import * as THREE from "three";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import { prepareCollisionWindingRay } from "./prepareCollisionWindingRay";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import { admitCollisionVertices } from "./admitCollisionVertices";
import type { IPosedSurface } from "./IPosedSurface";
import type { IDrawnEdges } from "./IDrawnEdges";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { POSED_EDGES } from "./POSED_EDGES";
import { buildDrawnEdges } from "./buildDrawnEdges";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { POSED_WINDING } from "./POSED_WINDING";

/** Prepare the live vertex reader and its error only after admission. */
export function prepareLazyPosedCollisionSurface(
  budget: ICollisionSurfaceBudget,
  topology: ICollisionTopology,
  prepare: () => IPreparedSurfaceRead,
  labels: ((vertex: number) => string | undefined) | undefined,
  admitted: boolean,
): AutoMovieRenderInspectionGeometry.IPartSurface["read"] {
  let result: CollisionSurfaceRead | undefined;
  return (): CollisionSurfaceRead => {
    if (result !== undefined) return result;
    if (!admitted && !admitCollisionVertices(budget, topology.positions.count))
      return (result = { success: false, type: "budget" });
    const { pose, error }: IPreparedSurfaceRead = prepare();
    const surface: IPosedSurface = poseSurface(topology, pose, error, labels);
    return (result = { success: true, surface });
  };
}

interface IPreparedSurfaceRead {
  pose(vertex: number, target: THREE.Vector3): THREE.Vector3;
  error: number;
}

/**
 * Pose every vertex, keep nondegenerate drawn triangles and their vertices.
 */
function poseSurface(
  topology: ICollisionTopology,
  pose: (vertex: number, target: THREE.Vector3) => THREE.Vector3,
  error: number,
  labels: ((vertex: number) => string | undefined) | undefined,
): IPosedSurface {
  const values: THREE.Vector3[] = Array.from(
    { length: topology.positions.count },
    (_: unknown, i: number): THREE.Vector3 => pose(i, new THREE.Vector3()),
  );
  let scale: number = 1;
  for (const p of values)
    scale = Math.max(scale, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
  const slack: number = error + 32 * 2 ** -23 * scale;
  const triangles: number[] = [];
  const drawn: Set<number> = new Set();
  const ab: THREE.Vector3 = new THREE.Vector3();
  const ac: THREE.Vector3 = new THREE.Vector3();
  const cross: THREE.Vector3 = new THREE.Vector3();
  for (let i: number = 0; i < topology.triangles.length; i += 3) {
    const a: number = topology.triangles[i]!;
    const b: number = topology.triangles[i + 1]!;
    const c: number = topology.triangles[i + 2]!;
    ab.subVectors(values[b]!, values[a]!);
    ac.subVectors(values[c]!, values[a]!);
    if (
      cross.crossVectors(ab, ac).length() <=
      2 * slack * (ab.length() + ac.length() + 2 * slack)
    )
      continue;
    triangles.push(a, b, c);
    drawn.add(a);
    drawn.add(b);
    drawn.add(c);
  }
  const bounds: THREE.Box3 = new THREE.Box3();
  for (const vertex of drawn) bounds.expandByPoint(values[vertex]!);
  const posedTriangles: Uint32Array = Uint32Array.from(triangles);
  const positioned = { values, triangles: posedTriangles };
  let edges: IDrawnEdges | undefined;
  let hierarchy: ITriangleHierarchy | undefined;
  let winding: ReturnType<typeof prepareCollisionWindingRay> | null;
  const readTriangles = (): ITriangleHierarchy =>
    (hierarchy ??= buildTriangleHierarchy(positioned));
  return {
    ...positioned,
    drawn: Uint32Array.from(drawn),
    error: slack,
    closed: topology.closed,
    bounds,
    [POSED_EDGES]: (): IDrawnEdges =>
      (edges ??= buildDrawnEdges(posedTriangles)),
    [POSED_TRIANGLES]: readTriangles,
    [POSED_WINDING]: () => {
      // A vertex may settle the pair before its first edge. Borrow the index
      // only after a crossing query has already paid to prepare it.
      if (hierarchy === undefined) return undefined;
      if (winding === undefined)
        winding = prepareCollisionWindingRay(positioned, hierarchy) ?? null;
      return winding ?? undefined;
    },
    ...(labels === undefined ? {} : { label: labels }),
  };
}
