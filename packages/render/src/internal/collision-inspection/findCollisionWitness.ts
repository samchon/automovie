import type { IAutoMovieSubjectBox } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { CollisionSolidResult } from "./CollisionSolidResult";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import type { IRigidSurfaceSnapshot } from "./IRigidSurfaceSnapshot";
import { areLocalRigidSurfacesSeparated } from "./areLocalRigidSurfacesSeparated";
import { areRigidBoxesSeparated } from "./areRigidBoxesSeparated";
import { isLocalRigidSurfaceOutside } from "./isLocalRigidSurfaceOutside";
import { readCollisionWorldBox } from "./readCollisionWorldBox";
import { readRigidTopologyCache } from "./readRigidTopologyCache";
import { searchDirection } from "./searchDirection";
import { spendTriangles } from "./spendTriangles";

/**
 * Search the drawn surface of each part of a candidate pair for a point inside
 * the other part's solid deeper than the allowance at that point.
 *
 * Vertices are tested first, then drawn edges: two penetrating closed surfaces
 * meet along curves that end where an edge of one crosses the other, so when
 * both directions are searched completely without a witness the drawn surfaces
 * do not penetrate beyond the tolerance, and the pair is clear.
 *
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
      const scale: number = Math.max(
        1,
        worldBoxMaxAbs(snapA.topology.bounds, snapA.world),
        worldBoxMaxAbs(snapB.topology.bounds, snapB.world),
      );
      const minAllowance: number = Math.min(
        allowance(pair.first, undefined, undefined),
        allowance(pair.second, undefined, undefined),
      );
      const worldMargin: number =
        Math.max(0, -minAllowance) + EPS_SCALE * scale;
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
        )
      ) {
        const cost: number =
          Math.min(
            snapA.topology.triangles.length,
            snapB.topology.triangles.length,
          ) / 3;
        if (budget.comparisons === 0 || !spendTriangles(budget, cost))
          return { success: false, type: "budget" };
        --budget.comparisons;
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
        if (budget.comparisons < cmpCost || !spendTriangles(budget, triCost))
          return { success: false, type: "budget" };
        budget.comparisons -= cmpCost;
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
  return limited
    ? { success: false, type: "budget" }
    : complete
      ? { success: true, type: "clear" }
      : { success: false, type: "incomplete" };
}

/** Exact binary64 value of `64 * 2^-23` (`2^-17`). */
const EPS_SCALE: number = 64 / 8_388_608;

function worldBoxMaxAbs(local: THREE.Box3, matrix: THREE.Matrix4): number {
  if (local.isEmpty()) return Infinity;
  const e: readonly number[] = matrix.elements;
  if (e[3] !== 0 || e[7] !== 0 || e[11] !== 0 || e[15] !== 1) {
    const box: IAutoMovieSubjectBox = readCollisionWorldBox(local, matrix);
    return Math.max(
      Math.abs(box.min.x),
      Math.abs(box.min.y),
      Math.abs(box.min.z),
      Math.abs(box.max.x),
      Math.abs(box.max.y),
      Math.abs(box.max.z),
    );
  }
  const lx0: number = local.min.x;
  const ly0: number = local.min.y;
  const lz0: number = local.min.z;
  const lx1: number = local.max.x;
  const ly1: number = local.max.y;
  const lz1: number = local.max.z;

  const ax0: number = e[0]! * lx0;
  const ax1: number = e[0]! * lx1;
  const bx0: number = e[4]! * ly0;
  const bx1: number = e[4]! * ly1;
  const cx0: number = e[8]! * lz0;
  const cx1: number = e[8]! * lz1;
  const minX: number =
    e[12]! +
    (ax0 < ax1 ? ax0 : ax1) +
    (bx0 < bx1 ? bx0 : bx1) +
    (cx0 < cx1 ? cx0 : cx1);
  const maxX: number =
    e[12]! +
    (ax0 > ax1 ? ax0 : ax1) +
    (bx0 > bx1 ? bx0 : bx1) +
    (cx0 > cx1 ? cx0 : cx1);

  const ay0: number = e[1]! * lx0;
  const ay1: number = e[1]! * lx1;
  const by0: number = e[5]! * ly0;
  const by1: number = e[5]! * ly1;
  const cy0: number = e[9]! * lz0;
  const cy1: number = e[9]! * lz1;
  const minY: number =
    e[13]! +
    (ay0 < ay1 ? ay0 : ay1) +
    (by0 < by1 ? by0 : by1) +
    (cy0 < cy1 ? cy0 : cy1);
  const maxY: number =
    e[13]! +
    (ay0 > ay1 ? ay0 : ay1) +
    (by0 > by1 ? by0 : by1) +
    (cy0 > cy1 ? cy0 : cy1);

  const az0: number = e[2]! * lx0;
  const az1: number = e[2]! * lx1;
  const bz0: number = e[6]! * ly0;
  const bz1: number = e[6]! * ly1;
  const cz0: number = e[10]! * lz0;
  const cz1: number = e[10]! * lz1;
  const minZ: number =
    e[14]! +
    (az0 < az1 ? az0 : az1) +
    (bz0 < bz1 ? bz0 : bz1) +
    (cz0 < cz1 ? cz0 : cz1);
  const maxZ: number =
    e[14]! +
    (az0 > az1 ? az0 : az1) +
    (bz0 > bz1 ? bz0 : bz1) +
    (cz0 > cz1 ? cz0 : cz1);

  return Math.max(
    Math.abs(minX),
    Math.abs(minY),
    Math.abs(minZ),
    Math.abs(maxX),
    Math.abs(maxY),
    Math.abs(maxZ),
  );
}
