import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { CollisionSolidResult } from "./CollisionSolidResult";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import type { IRigidSurfaceSnapshot } from "./IRigidSurfaceSnapshot";
import { affordsCollisionWork } from "./affordsCollisionWork";
import { areLocalRigidSurfacesSeparated } from "./areLocalRigidSurfacesSeparated";
import { areRigidBoxesSeparated } from "./areRigidBoxesSeparated";
import { isLocalRigidSurfaceOutside } from "./isLocalRigidSurfaceOutside";
import { readCollisionRoundingBound } from "./readCollisionRoundingBound";
import { readRigidTopologyCache } from "./readRigidTopologyCache";
import { searchCrossing } from "./searchCrossing";
import { searchDirection } from "./searchDirection";
import { spendCollisionWork } from "./spendCollisionWork";

/**
 * Search the drawn surface of each part of a candidate pair for a point inside
 * the other part's solid deeper than the allowance at that point.
 *
 * Vertices are tested first, then drawn edges: two penetrating closed surfaces
 * meet along curves that end where an edge of one crosses the other, so when
 * both directions are searched completely without a witness the drawn surfaces
 * do not penetrate beyond the tolerance, and the pair is clear. An open surface
 * has no solid, so the pair is searched for triangles that cross instead.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the box of a
 * transformed box
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the axes of two
 * boxes and the traversal of two hierarchies
 * @param props The pair, the part solids and surfaces, the allowance law and
 *   the shared work budget.
 * @returns A witness, a proof of clearance, an exhausted budget, or an
 *   incomplete search.
 */
export function findCollisionWitness(
  props: IFindCollisionWitnessProps,
): CollisionWitnessOutcome {
  const { pair, surfaces, solidOf, allowance, budget } = props;
  // Rigid OBB early rejection (JoltPhysics `AABox::Transformed` / FCL `OBB::overlap`):
  // when both parts are closed rigid snapshots whose local bounding boxes are
  // strictly separated in either part's local frame, clear the pair without
  // posing vertices or building triangle hierarchies.
  const firstSurface: AutoMovieRenderInspectionGeometry.IPartSurface | undefined =
    surfaces.get(pair.first);
  const secondSurface: AutoMovieRenderInspectionGeometry.IPartSurface | undefined =
    surfaces.get(pair.second);
  if (
    firstSurface !== undefined &&
    secondSurface !== undefined &&
    firstSurface.owns === undefined &&
    secondSurface.owns === undefined
  ) {
    const snapA: IRigidSurfaceSnapshot | undefined =
      firstSurface.rigidSnapshot;
    const snapB: IRigidSurfaceSnapshot | undefined =
      secondSurface.rigidSnapshot;
    if (
      snapA !== undefined &&
      snapB !== undefined &&
      snapA.topology.closed &&
      snapB.topology.closed
    ) {
      const minAllowance: number = Math.min(
        allowance(pair.first, undefined, undefined),
        allowance(pair.second, undefined, undefined),
      );
      const worldMargin: number =
        Math.max(0, -minAllowance) +
        readCollisionRoundingBound([
          [snapA.topology.bounds, snapA.world],
          [snapB.topology.bounds, snapB.world],
        ]);
      // Both proofs failed for the caller at a margin no wider than this one,
      // so they fail here too and spend nothing.
      const rejected: boolean =
        props.rejected !== undefined && worldMargin >= props.rejected;
      if (
        !rejected &&
        areRigidBoxesSeparated(
          snapA.topology.bounds,
          snapA.world,
          snapB.topology.bounds,
          snapB.world,
          worldMargin,
        ) !== null
      ) {
        const cost: number =
          Math.min(
            snapA.topology.triangles.length,
            snapB.topology.triangles.length,
          ) / 3;
        if (
          !affordsCollisionWork(budget, "comparisons", 1) ||
          !spendCollisionWork(budget, "surfaceTriangles", cost)
        )
          return { success: false, type: "budget" };
        spendCollisionWork(budget, "comparisons", 1);
        return { success: true, type: "clear" };
      }
      // Tier 2 local-space dual-BVH separation + Jordan-Brouwer exterior check
      // (FCL `MeshDistanceTraversalNode`): when both rigid meshes are strictly
      // separated beyond `worldMargin` and every connected component of each
      // lies outside the other, clear the pair without posing full vertex
      // buffers or refitting world-space triangle hierarchies.
      if (
        !rejected &&
        minAllowance >= 0 &&
        areLocalRigidSurfacesSeparated(
          snapA.topology,
          snapA.world,
          snapB.topology,
          snapB.world,
          worldMargin,
        ) !== null &&
        isLocalRigidSurfaceOutside(
          snapA.topology,
          snapA.world,
          snapB.topology,
          snapB.world,
        ) &&
        isLocalRigidSurfaceOutside(
          snapB.topology,
          snapB.world,
          snapA.topology,
          snapA.world,
        )
      ) {
        const compA: number = readRigidTopologyCache(snapA.topology).components()
          .length;
        const compB: number = readRigidTopologyCache(snapB.topology).components()
          .length;
        const triCost: number =
          compA * (snapB.topology.triangles.length / 3) +
          compB * (snapA.topology.triangles.length / 3);
        const cmpCost: number = compA + compB;
        if (
          !affordsCollisionWork(budget, "comparisons", cmpCost) ||
          !spendCollisionWork(budget, "surfaceTriangles", triCost)
        )
          return { success: false, type: "budget" };
        spendCollisionWork(budget, "comparisons", cmpCost);
        return { success: true, type: "clear" };
      }
    }
  }
  let limited: boolean = false;
  let complete: boolean = true;
  let separatedMargin: number | undefined;
  function recordSeparated(margin: number): void {
    if (separatedMargin === undefined || margin > separatedMargin)
      separatedMargin = margin;
  }
  for (let pass: number = 0; pass < 2; ++pass) {
    const mover: string = pass === 0 ? pair.first : pair.second;
    const holder: string = pass === 0 ? pair.second : pair.first;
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
      ...(props.observeAllowed === undefined ? {} : { observeAllowed: props.observeAllowed }),
      ...(separatedMargin === undefined ? {} : { separatedMargin }),
      onSeparated: recordSeparated,
    });
    if (found.success && found.type === "witness") return found;
    if (!found.success && found.type === "budget") limited = true;
  }
  if (!complete && firstSurface !== undefined && secondSurface !== undefined) {
    const first: CollisionSurfaceRead = firstSurface.read();
    const second: CollisionSurfaceRead = secondSurface.read();
    if (
      first.success &&
      second.success &&
      !(first.surface.closed &&
      second.surface.closed)
    ) {
      const crossing: CollisionWitnessOutcome = searchCrossing({
        first: {
          id: pair.first,
          surface: first.surface,
          owns: firstSurface.owns,
        },
        second: {
          id: pair.second,
          surface: second.surface,
          owns: secondSurface.owns,
        },
        allowance,
        budget,
        ...(props.observeAllowed === undefined ? {} : { observeAllowed: props.observeAllowed }),
      });
      if (crossing.success && crossing.type === "witness") return crossing;
      if (!crossing.success) return crossing;
      complete = true;
    }
  }
  return limited
    ? { success: false, type: "budget" }
    : complete
      ? { success: true, type: "clear" }
      : { success: false, type: "incomplete" };
}
