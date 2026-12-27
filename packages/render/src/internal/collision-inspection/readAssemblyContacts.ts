import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySingleRounding,
} from "@automovie/geometry";
import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { IAssemblyOverlap } from "./IAssemblyOverlap";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IPosedSurface } from "./IPosedSurface";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { areSurfacesSeparated } from "./areSurfacesSeparated";
import { judgeDrawnPair } from "./judgeDrawnPair";
import { prepareRigidCollisionSurface } from "./prepareRigidCollisionSurface";
import { readCollisionTopology } from "./readCollisionTopology";
import { readCollisionWorldBox } from "./readCollisionWorldBox";

/**
 * The pairs of a built rigid assembly's parts that touch in the built pose, by
 * the parts' uuids: MoveIt's default-pose rule. A pair already in contact in
 * the default (built) pose is disabled in the allowed collision matrix
 * (Chitta, Sucan and Cousins 2012, MoveIt!, IEEE Robot Autom Mag 19(1):18-19,
 * the setup assistant's "Default" pairs), so a hinge's pin and its socket, or a
 * rudder blade through its slot, stay exempt after the hinge turns, while every
 * pair that was apart as built is checked.
 *
 * Each part is a plain mesh's drawn surface, open or closed, placed at its built
 * placement relative to the root, so the reading does not depend on where the
 * model stands or what it has done since. Two parts touch when their gap is
 * below what the coordinates can tell from none, or within the `fit` the
 * author of the assembly states. Of parts whose built bounds come that near, the
 * drawn triangles are compared, and physics tells whether one lies in the other
 * whole. The assembly binding prepares
 * these pairs from the built geometry for later checks between rigid groups.
 *
 * @param built The parts and their built placements.
 * @param stated The metres that two parts, by uuid, may lie in each other. With it
 *   each pair that lies deeper goes to `overlaps`; it stays a touching pair. A pair
 *   that may lie in each other at any depth, `Infinity`, is not measured.
 * @param asked Whether two parts, by uuid, are compared at all. Absent, all are.
 * @returns Each touching pair as `uuid|uuid`, the smaller first.
 */
export function readAssemblyContacts(
  built: AutoMovieRenderCollisionSource.IAssemblyBuilt,
  stated?: (first: string, second: string) => number,
  overlaps: IAssemblyOverlap[] = [],
  asked?: (first: string, second: string) => boolean,
): ReadonlySet<string> {
  const budget: ICollisionSurfaceBudget = {
    posedVertices: null,
  };
  const surfaces: Map<string, ICollisionPartSurface> = new Map();
  const boxes: { id: string; box: IAutoMovieSubjectBox }[] = [];
  for (const { part, built: placement } of built.parts) {
    if (!(part instanceof THREE.Mesh) || part.constructor !== THREE.Mesh)
      continue;
    const topology: ICollisionTopology | null =
      readCollisionTopology(part.geometry);
    if (topology === null) continue;
    const box: IAutoMovieSubjectBox = readCollisionWorldBox(
      topology.bounds,
      placement,
    );
    surfaces.set(
      part.uuid,
      prepareRigidCollisionSurface(budget, topology, placement),
    );
    boxes.push({ id: part.uuid, box });
  }
  const found: Set<string> = new Set();
  // Three stored places decide a gap: one on each surface and the one between.
  const roundings: readonly number[] = boxes.map(
    ({ box: { min, max } }): number =>
      3 * AutoMovieGeometrySingleRounding.reach(min.x, min.y, min.z, max.x, max.y, max.z),
  );
  const fit: number = built.fit ?? 0;
  for (const [i, j] of listNearPairs(
    boxes.map(({ box }): IAutoMovieSubjectBox => box),
    roundings.reduce((most, one) => Math.max(most, fit + 2 * one), fit),
  )) {
    const first: IAutoMovieSubjectBox = boxes[i]!.box;
    const second: IAutoMovieSubjectBox = boxes[j]!.box;
    const rounding: number = Math.max(roundings[i]!, roundings[j]!);
    const gap: number = fit + 2 * rounding;
    const grown: IAutoMovieSubjectBox = {
      min: {
        x: first.min.x - gap,
        y: first.min.y - gap,
        z: first.min.z - gap,
      },
      max: {
        x: first.max.x + gap,
        y: first.max.y + gap,
        z: first.max.z + gap,
      },
    };
    if (
      !AutoMovieGeometryMeshInspectionOperations.subjectBoxesOverlap(
        grown,
        second,
      )
    )
      continue;
    const a: string = boxes[i]!.id;
    const b: string = boxes[j]!.id;
    if (asked?.(a, b) === false) continue;
    const judge = (give: number): CollisionHitResolution =>
      judgeDrawnPair({
        first: surfaces.get(a),
        second: surfaces.get(b),
        give,
        scopes: [],
        budget: { comparisons: null, surfaceTriangles: null },
      });
    if (!comeWithin(surfaces.get(a)!, surfaces.get(b)!, gap)) {
      // A part that lies in the other whole is as far from its surface as it is deep.
      const inside: CollisionHitResolution = judge(0);
      if (!inside.success || inside.type === "clear") continue;
    }
    found.add(a < b ? `${a}|${b}` : `${b}|${a}`);
    const allowed: number = stated?.(a, b) ?? Infinity;
    if (allowed === Infinity) continue;
    const deep: CollisionHitResolution = judge(allowed);
    if (deep.success && deep.type === "witness")
      overlaps.push({ first: a, second: b, depth: -deep.separation });
  }
  return found;
}

/** Whether a drawn triangle of one part comes as near as a gap to one of the other. */
function comeWithin(
  first: ICollisionPartSurface,
  second: ICollisionPartSurface,
  gap: number,
): boolean {
  const [a, b]: readonly CollisionSurfaceRead[] = [first.read(), second.read()];
  if (!a!.success || !b!.success) return false;
  const one: IPosedSurface = a.surface;
  const other: IPosedSurface = b.surface;
  if (one.triangles.length === 0 || other.triangles.length === 0) return false;
  return !areSurfacesSeparated(
    one,
    one[POSED_TRIANGLES]!(),
    other,
    other[POSED_TRIANGLES]!(),
    gap,
  );
}

/**
 * List the pairs of boxes whose spans along x come within a gap of each other, in the
 * order of the boxes, by a sweep over their sorted starts.
 */
function listNearPairs(
  boxes: readonly IAutoMovieSubjectBox[],
  gap: number,
): readonly (readonly [number, number])[] {
  const order: readonly number[] = boxes
    .map((_, index): number => index)
    .sort((a, b): number => boxes[a]!.min.x - boxes[b]!.min.x);
  const pairs: (readonly [number, number])[] = [];
  for (const [place, i] of order.entries())
    for (let next: number = place + 1; next < order.length; ++next) {
      const j: number = order[next]!;
      if (boxes[j]!.min.x > boxes[i]!.max.x + gap) break;
      pairs.push(i < j ? [i, j] : [j, i]);
    }
  return pairs.sort(([a, b], [c, d]): number => a - c || b - d);
}
