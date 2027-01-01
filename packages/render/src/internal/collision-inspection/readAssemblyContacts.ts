import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometrySingleRounding,
} from "@automovie/geometry";
import type { IAutoMovieSubjectBox } from "@automovie/interface";
import { AutoMoviePhysicsSurfaceGap } from "@automovie/physics";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { IAssemblyOverlap } from "./IAssemblyOverlap";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import { judgeDrawnPair } from "./judgeDrawnPair";
import { placeRigidSurface } from "./placeRigidSurface";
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
 * author of the assembly states. Of parts whose built bounds come that near, physics
 * tells whether the drawn triangles do and whether one part lies in the other
 * whole. The assembly binding prepares
 * these pairs from the built geometry for later checks between rigid groups.
 *
 * @param built The parts and their built placements.
 * @param stated The metres that two parts, by uuid, may lie in each other. With it
 *   each pair that lies deeper, or fills the same room deeper, goes to `overlaps`, and so
 *   does one of which physics cannot decide it, without a depth. Either stays a touching
 *   pair, since it is told as built. A pair that may lie in each other at any depth,
 *   `Infinity`, is not measured.
 * @param topologyOf Reads the mesh in its local axes. A caller that reads the same
 *   buffers for another check may share its reading.
 * @returns Each touching pair as `uuid|uuid`, the smaller first.
 */
export function readAssemblyContacts(
  built: AutoMovieRenderCollisionSource.IAssemblyBuilt,
  stated?: (first: string, second: string) => number,
  overlaps: IAssemblyOverlap[] = [],
  topologyOf: typeof readCollisionTopology = readCollisionTopology,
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
      topologyOf(part.geometry);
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
  for (const [i, j] of listNearPairs(boxes, roundings, fit)) {
    const a: string = boxes[i]!.id;
    const b: string = boxes[j]!.id;
    const apart: AutoMoviePhysicsSurfaceGap.IProof | null = AutoMoviePhysicsSurfaceGap.prove({
      a: placeRigidSurface(surfaces.get(a))!,
      b: placeRigidSurface(surfaces.get(b))!,
      least: fit + 2 * Math.max(roundings[i]!, roundings[j]!),
    });
    // A part that lies in the other whole is as far from its surface as it is deep.
    if (apart?.nested === false) continue;
    found.add(a < b ? `${a}|${b}` : `${b}|${a}`);
    const allowed: number = stated?.(a, b) ?? Infinity;
    if (allowed === Infinity) continue;
    const deep: CollisionHitResolution = judgeDrawnPair({
      first: surfaces.get(a),
      second: surfaces.get(b),
      give: allowed,
      scopes: [],
      budget: { comparisons: null, surfaceTriangles: null },
    });
    if (!deep.success) overlaps.push({ first: a, second: b, depth: null });
    else if (deep.type === "witness")
      overlaps.push({ first: a, second: b, depth: -deep.separation });
  }
  return found;
}

/**
 * Sweep by X, keeping only pairs that meet on all three axes within their gap.
 * Restore assembly order before measuring the surfaces.
 */
function listNearPairs(
  boxes: readonly { readonly box: IAutoMovieSubjectBox }[],
  roundings: readonly number[],
  fit: number,
): readonly (readonly [number, number])[] {
  const widest: number = roundings.reduce(
    (most, one) => Math.max(most, fit + 2 * one),
    fit,
  );
  const order: readonly number[] = boxes
    .map((_, index): number => index)
    .sort((a, b): number => boxes[a]!.box.min.x - boxes[b]!.box.min.x);
  const pairs: (readonly [number, number])[] = [];
  for (const [place, i] of order.entries())
    for (let next: number = place + 1; next < order.length; ++next) {
      const j: number = order[next]!;
      if (boxes[j]!.box.min.x > boxes[i]!.box.max.x + widest) break;
      // Growing the other box can round a boundary in the opposite direction.
      const forward: boolean = i < j;
      const a: number = forward ? i : j;
      const b: number = forward ? j : i;
      const first: IAutoMovieSubjectBox = boxes[a]!.box;
      const gap: number = fit + 2 * Math.max(roundings[a]!, roundings[b]!);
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
      if (AutoMovieGeometryMeshInspectionOperations.subjectBoxesOverlap(grown, boxes[b]!.box))
        pairs.push([a, b]);
    }
  return pairs.sort(([a, b], [c, d]): number => a - c || b - d);
}
