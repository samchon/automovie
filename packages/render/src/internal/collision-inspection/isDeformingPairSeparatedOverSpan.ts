import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { IHierarchy } from "./IHierarchy";
import type { IPosedSurface } from "./IPosedSurface";
import { queryEntry } from "./queryEntry";
import { tightInclusionEdgeEdgeCcd } from "./tightInclusionEdgeEdgeCcd";
import { tightInclusionVertexFaceCcd } from "./tightInclusionVertexFaceCcd";

/**
 * Prove that two deforming, skinned, or non-rigidly moving closed triangle
 * surfaces with matching endpoint topologies cannot cross over `[t0, t1]` using
 * Tight-Inclusion continuous collision detection.
 *
 * Builds swept-triangle BVHs over each surface's `[t0, t1]` vertex motion and
 * tests every overlapping swept triangle pair with exact conservative interval
 * arithmetic (`tightInclusionVertexFaceCcd` and `tightInclusionEdgeEdgeCcd`,
 * Wang et al. SIGGRAPH 2021, commit `6f84001a790a`, MIT license). To remain
 * conservative under non-linear (rotational or dual-quaternion skinning) arc
 * deviation, callers supply `nonLinearMargin` (such as half the maximum chord
 * deviation or joint arc sagitta), which is added to both surfaces' pose errors
 * as Tight-Inclusion's minimum separation `ms`.
 *
 * @returns `true` only when every triangle pair is mathematically proven to
 *   stay strictly separated over `[t0, t1]`; `false` otherwise.
 */
export function isDeformingPairSeparatedOverSpan(
  surfA0: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
  surfA1: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
  surfB0: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
  surfB1: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
  nonLinearMargin: number = 0,
): boolean {
  if (
    surfA0 === undefined ||
    surfA1 === undefined ||
    surfB0 === undefined ||
    surfB1 === undefined ||
    surfA0.owns !== undefined ||
    surfA1.owns !== undefined ||
    surfB0.owns !== undefined ||
    surfB1.owns !== undefined
  )
    return false;

  const readA0: CollisionSurfaceRead = surfA0.read();
  if (!readA0.success || !readA0.surface.closed) return false;
  const readA1: CollisionSurfaceRead = surfA1.read();
  if (!readA1.success || !readA1.surface.closed) return false;
  const readB0: CollisionSurfaceRead = surfB0.read();
  if (!readB0.success || !readB0.surface.closed) return false;
  const readB1: CollisionSurfaceRead = surfB1.read();
  if (!readB1.success || !readB1.surface.closed) return false;

  const a0: IPosedSurface = readA0.surface;
  const a1: IPosedSurface = readA1.surface;
  const b0: IPosedSurface = readB0.surface;
  const b1: IPosedSurface = readB1.surface;

  if (
    a0.triangles.length !== a1.triangles.length ||
    b0.triangles.length !== b1.triangles.length ||
    a0.values.length !== a1.values.length ||
    b0.values.length !== b1.values.length
  )
    return false;
  for (let i: number = 0; i < a0.triangles.length; ++i)
    if (a0.triangles[i] !== a1.triangles[i]) return false;
  for (let i: number = 0; i < b0.triangles.length; ++i)
    if (b0.triangles[i] !== b1.triangles[i]) return false;

  const minSeparation: number =
    Math.max(a0.error, a1.error) +
    Math.max(b0.error, b1.error) +
    Math.max(0, nonLinearMargin);
  const halfPad: number = 0.5 * minSeparation + 1e-9;

  // Quick swept-surface AABB rejection before building triangle BVHs.
  const aMinX: number = Math.min(a0.bounds.min.x, a1.bounds.min.x) - halfPad;
  const aMinY: number = Math.min(a0.bounds.min.y, a1.bounds.min.y) - halfPad;
  const aMinZ: number = Math.min(a0.bounds.min.z, a1.bounds.min.z) - halfPad;
  const aMaxX: number = Math.max(a0.bounds.max.x, a1.bounds.max.x) + halfPad;
  const aMaxY: number = Math.max(a0.bounds.max.y, a1.bounds.max.y) + halfPad;
  const aMaxZ: number = Math.max(a0.bounds.max.z, a1.bounds.max.z) + halfPad;
  const bMinX: number = Math.min(b0.bounds.min.x, b1.bounds.min.x) - halfPad;
  const bMinY: number = Math.min(b0.bounds.min.y, b1.bounds.min.y) - halfPad;
  const bMinZ: number = Math.min(b0.bounds.min.z, b1.bounds.min.z) - halfPad;
  const bMaxX: number = Math.max(b0.bounds.max.x, b1.bounds.max.x) + halfPad;
  const bMaxY: number = Math.max(b0.bounds.max.y, b1.bounds.max.y) + halfPad;
  const bMaxZ: number = Math.max(b0.bounds.max.z, b1.bounds.max.z) + halfPad;
  if (
    aMaxX < bMinX ||
    bMaxX < aMinX ||
    aMaxY < bMinY ||
    bMaxY < aMinY ||
    aMaxZ < bMinZ ||
    bMaxZ < aMinZ
  )
    return true;

  const treeA: IHierarchy = buildSweptTriangleHierarchy(a0, a1, halfPad);
  const treeB: IHierarchy = buildSweptTriangleHierarchy(b0, b1, halfPad);
  const trisA: Uint32Array = a0.triangles;
  const trisB: Uint32Array = b0.triangles;

  function boxSize(node: Pick<IHierarchy, "low" | "high">): number {
    return (
      node.high[0]! -
      node.low[0]! +
      (node.high[1]! - node.low[1]!) +
      (node.high[2]! - node.low[2]!)
    );
  }

  function recurse(nodeA: IHierarchy, nodeB: IHierarchy): boolean {
    if (!boxesOverlap(nodeA, nodeB)) return true;
    if (nodeA.type === "leaf" && nodeB.type === "leaf") {
      for (const entryA of nodeA.triangles) {
        const ia: number = entryA.ordinal * 3;
        const aIdx0: number = trisA[ia]!;
        const aIdx1: number = trisA[ia + 1]!;
        const aIdx2: number = trisA[ia + 2]!;
        for (const entryB of nodeB.triangles) {
          if (!boxesOverlap(entryA, entryB)) continue;
          const ib: number = entryB.ordinal * 3;
          const bIdx0: number = trisB[ib]!;
          const bIdx1: number = trisB[ib + 1]!;
          const bIdx2: number = trisB[ib + 2]!;
          if (
            trianglePairImpacts(
              a0.values[aIdx0]!,
              a0.values[aIdx1]!,
              a0.values[aIdx2]!,
              a1.values[aIdx0]!,
              a1.values[aIdx1]!,
              a1.values[aIdx2]!,
              b0.values[bIdx0]!,
              b0.values[bIdx1]!,
              b0.values[bIdx2]!,
              b1.values[bIdx0]!,
              b1.values[bIdx1]!,
              b1.values[bIdx2]!,
              minSeparation,
            )
          )
            return false;
        }
      }
      return true;
    }
    if (
      nodeB.type === "leaf" ||
      (nodeA.type === "branch" && boxSize(nodeA) > boxSize(nodeB))
    ) {
      if (nodeA.type === "branch")
        return recurse(nodeA.left, nodeB) && recurse(nodeA.right, nodeB);
    }
    if (nodeB.type === "branch")
      return recurse(nodeA, nodeB.left) && recurse(nodeA, nodeB.right);
    return true;
  }

  return recurse(treeA, treeB);
}

function buildSweptTriangleHierarchy(
  s0: IPosedSurface,
  s1: IPosedSurface,
  pad: number,
): IHierarchy {
  const tris: Uint32Array = s0.triangles;
  const v0: IPosedSurface["values"] = s0.values;
  const v1: IPosedSurface["values"] = s1.values;
  const count: number = tris.length / 3;
  const entries: IAutoMovieSpatialQueryEntry[] = new Array(count);
  for (let ordinal: number = 0; ordinal < count; ++ordinal) {
    const base: number = ordinal * 3;
    const i0: number = tris[base]!;
    const i1: number = tris[base + 1]!;
    const i2: number = tris[base + 2]!;
    const a0: THREE.Vector3 = v0[i0]!;
    const b0: THREE.Vector3 = v0[i1]!;
    const c0: THREE.Vector3 = v0[i2]!;
    const a1: THREE.Vector3 = v1[i0]!;
    const b1: THREE.Vector3 = v1[i1]!;
    const c1: THREE.Vector3 = v1[i2]!;
    entries[ordinal] = queryEntry(
      ordinal,
      [
        Math.min(a0.x, b0.x, c0.x, a1.x, b1.x, c1.x) - pad,
        Math.min(a0.y, b0.y, c0.y, a1.y, b1.y, c1.y) - pad,
        Math.min(a0.z, b0.z, c0.z, a1.z, b1.z, c1.z) - pad,
      ],
      [
        Math.max(a0.x, b0.x, c0.x, a1.x, b1.x, c1.x) + pad,
        Math.max(a0.y, b0.y, c0.y, a1.y, b1.y, c1.y) + pad,
        Math.max(a0.z, b0.z, c0.z, a1.z, b1.z, c1.z) + pad,
      ],
    );
  }
  return AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(entries);
}

function boxesOverlap(
  a: Pick<IHierarchy, "low" | "high">,
  b: Pick<IHierarchy, "low" | "high">,
): boolean {
  return (
    a.low[0]! <= b.high[0]! &&
    b.low[0]! <= a.high[0]! &&
    a.low[1]! <= b.high[1]! &&
    b.low[1]! <= a.high[1]! &&
    a.low[2]! <= b.high[2]! &&
    b.low[2]! <= a.high[2]!
  );
}

function trianglePairImpacts(
  a0T0: THREE.Vector3,
  a1T0: THREE.Vector3,
  a2T0: THREE.Vector3,
  a0T1: THREE.Vector3,
  a1T1: THREE.Vector3,
  a2T1: THREE.Vector3,
  b0T0: THREE.Vector3,
  b1T0: THREE.Vector3,
  b2T0: THREE.Vector3,
  b0T1: THREE.Vector3,
  b1T1: THREE.Vector3,
  b2T1: THREE.Vector3,
  minSeparation: number,
): boolean {
  // 6 vertex-face pairs (each vertex of A vs face B, each vertex of B vs face A).
  if (
    tightInclusionVertexFaceCcd(
      a0T0,
      b0T0,
      b1T0,
      b2T0,
      a0T1,
      b0T1,
      b1T1,
      b2T1,
      minSeparation,
    ) ||
    tightInclusionVertexFaceCcd(
      a1T0,
      b0T0,
      b1T0,
      b2T0,
      a1T1,
      b0T1,
      b1T1,
      b2T1,
      minSeparation,
    ) ||
    tightInclusionVertexFaceCcd(
      a2T0,
      b0T0,
      b1T0,
      b2T0,
      a2T1,
      b0T1,
      b1T1,
      b2T1,
      minSeparation,
    ) ||
    tightInclusionVertexFaceCcd(
      b0T0,
      a0T0,
      a1T0,
      a2T0,
      b0T1,
      a0T1,
      a1T1,
      a2T1,
      minSeparation,
    ) ||
    tightInclusionVertexFaceCcd(
      b1T0,
      a0T0,
      a1T0,
      a2T0,
      b1T1,
      a0T1,
      a1T1,
      a2T1,
      minSeparation,
    ) ||
    tightInclusionVertexFaceCcd(
      b2T0,
      a0T0,
      a1T0,
      a2T0,
      b2T1,
      a0T1,
      a1T1,
      a2T1,
      minSeparation,
    )
  )
    return true;

  // 9 edge-edge pairs (3 edges of A against 3 edges of B).
  const edgesAT0: readonly [THREE.Vector3, THREE.Vector3][] = [
    [a0T0, a1T0],
    [a1T0, a2T0],
    [a2T0, a0T0],
  ];
  const edgesAT1: readonly [THREE.Vector3, THREE.Vector3][] = [
    [a0T1, a1T1],
    [a1T1, a2T1],
    [a2T1, a0T1],
  ];
  const edgesBT0: readonly [THREE.Vector3, THREE.Vector3][] = [
    [b0T0, b1T0],
    [b1T0, b2T0],
    [b2T0, b0T0],
  ];
  const edgesBT1: readonly [THREE.Vector3, THREE.Vector3][] = [
    [b0T1, b1T1],
    [b1T1, b2T1],
    [b2T1, b0T1],
  ];
  for (let i: number = 0; i < 3; ++i) {
    const [ea00, ea10] = edgesAT0[i]!;
    const [ea01, ea11] = edgesAT1[i]!;
    for (let j: number = 0; j < 3; ++j) {
      const [eb00, eb10] = edgesBT0[j]!;
      const [eb01, eb11] = edgesBT1[j]!;
      if (
        tightInclusionEdgeEdgeCcd(
          ea00,
          ea10,
          eb00,
          eb10,
          ea01,
          ea11,
          eb01,
          eb11,
          minSeparation,
        )
      )
        return true;
    }
  }
  return false;
}
