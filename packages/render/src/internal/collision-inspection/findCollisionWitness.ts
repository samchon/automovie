import * as THREE from "three";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import { readDrawnCollisionEdges } from "./readDrawnCollisionEdges";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { CollisionSolidResult } from "./CollisionSolidResult";
import { spendTriangles } from "./spendTriangles";
import type { ICollisionDepth } from "./ICollisionDepth";
import type { IEdgeQueryResult } from "./IEdgeQueryResult";
import type { ICollisionSolid } from "./ICollisionSolid";

/**
 * Search the drawn surface of each part of a candidate pair for a point inside
 * the other part's solid deeper than the allowance at that point.
 *
 * Vertices are tested first, then drawn edges: two penetrating closed surfaces
 * meet along curves that end where an edge of one crosses the other, so when
 * both directions are searched completely without a witness the drawn surfaces
 * do not penetrate beyond the tolerance, and the pair is clear.
 * Parameter props: The pair, the part solids and surfaces, the allowance law and
 * the shared work budget.
 * Returns: A witness, a proof of clearance, an exhausted budget, or an
 * incomplete search.
 */
export function findCollisionWitness(
  props: IFindCollisionWitnessProps,
): CollisionWitnessOutcome {
  const { pair, surfaces, solidOf, allowance, budget } = props;
  let limited: boolean = false;
  let complete: boolean = true;
  for (const [mover, holder] of [
    [pair.first, pair.second],
    [pair.second, pair.first],
  ] as const) {
    const source: AutoMovieRenderInspectionGeometry.IPartSurface | undefined =
      surfaces.get(mover);
    const holderSolid: CollisionSolidResult = solidOf(holder);
    if (
      source === undefined ||
      (!holderSolid.success && holderSolid.type === "incomplete")
    ) {
      complete = false;
      continue;
    }
    if (!holderSolid.success && holderSolid.type === "budget") {
      limited = true;
      continue;
    }
    const posed: CollisionSurfaceRead = source.read();
    if (!posed.success && posed.type === "budget") {
      limited = true;
      continue;
    }
    if (!posed.success && posed.type === "incomplete") {
      complete = false;
      continue;
    }
    const found: CollisionWitnessOutcome = searchDirection({
      mover,
      holder,
      source,
      posed: posed.surface,
      solid: holderSolid.solid,
      allowance,
      budget,
    });
    if (found.success && found.type === "witness") return found;
    if (!found.success && found.type === "budget") limited = true;
  }
  return limited
    ? { success: false, type: "budget" }
    : complete
      ? { success: true, type: "clear" }
      : { success: false, type: "incomplete" };
}

/**
 * Test one part's drawn vertices, then its drawn edges, against the other's
 * solid.
 */
function searchDirection(
  direction: ISearchDirection,
): CollisionWitnessOutcome {
  const { mover, source, posed, solid, allowance, budget } = direction;
  const reach: THREE.Box3 | null =
    solid.bounds === null
      ? null
      : solid.bounds.clone().expandByScalar(solid.error + posed.error);
  function spend(cost: number): boolean {
    if (budget.comparisons === 0 || !spendTriangles(budget, cost)) return false;
    --budget.comparisons;
    return true;
  }
  for (const vertex of posed.drawn) {
    const point: THREE.Vector3 = posed.values[vertex]!;
    if (reach !== null && !reach.containsPoint(point)) continue;
    if (source.owns !== undefined && !source.owns(point)) continue;
    if (!spend(solid.cost)) return { success: false, type: "budget" };
    const depth: ICollisionDepth = solid.distance(point);
    const limit: number =
      -allowance(mover, posed.label?.(vertex), depth.joint) -
      tolerance(posed.error + solid.error, point);
    if (depth.separation < limit) return witness(point, depth.separation);
  }
  const box: THREE.Box3 = new THREE.Box3();
  for (const [a, b] of readDrawnCollisionEdges(posed)) {
    const start: THREE.Vector3 = posed.values[a]!;
    const end: THREE.Vector3 = posed.values[b]!;
    if (reach !== null && !reach.intersectsBox(box.setFromPoints([start, end])))
      continue;
    if (source.owns !== undefined && !source.owns(start) && !source.owns(end))
      continue;
    if (!spend(0)) return { success: false, type: "budget" };
    // Before the deepest point and its joints are known, only the bare
    // tolerance can reject the edge: no window can be tighter than zero.
    const edgeTolerance: number = tolerance(
      posed.error + solid.error,
      start,
      end,
    );
    const deepest: IEdgeQueryResult = solid.deepest(
      start,
      end,
      -edgeTolerance,
      budget,
    );
    if (deepest === "budget") return { success: false, type: "budget" };
    if (deepest === null) continue;
    const near: number =
      deepest.point.distanceToSquared(start) <=
      deepest.point.distanceToSquared(end)
        ? a
        : b;
    const limit: number =
      -allowance(mover, posed.label?.(near), deepest.joint) - edgeTolerance;
    if (
      deepest.separation < limit &&
      (source.owns === undefined || source.owns(deepest.point))
    )
      return witness(deepest.point, deepest.separation);
  }
  return { success: true, type: "clear" };
}

/**
 * A witness outcome with a plain point.
 */
function witness(
  point: THREE.Vector3,
  separation: number,
): CollisionWitnessOutcome {
  return {
    success: true,
    type: "witness",
    point: { x: point.x, y: point.y, z: point.z },
    separation,
  };
}

/**
 * Pose error plus the single-precision allowance at these coordinates.
 */
function tolerance(error: number, ...points: THREE.Vector3[]): number {
  let scale: number = 1;
  for (const point of points)
    scale = Math.max(
      scale,
      Math.abs(point.x),
      Math.abs(point.y),
      Math.abs(point.z),
    );
  return error + 32 * 2 ** -23 * scale;
}

interface ISearchDirection {
  mover: string;
  holder: string;
  source: AutoMovieRenderInspectionGeometry.IPartSurface;
  posed: AutoMovieRenderInspectionGeometry.ISurface;
  solid: ICollisionSolid;
  allowance: IFindCollisionWitnessProps["allowance"];
  budget: IFindCollisionWitnessProps["budget"];
}
