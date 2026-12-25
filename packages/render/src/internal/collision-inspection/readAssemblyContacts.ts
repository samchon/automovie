import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { IAssemblyOverlap } from "./IAssemblyOverlap";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import { findCollisionWitness } from "./findCollisionWitness";
import { prepareCollisionSolidLookup } from "./prepareCollisionSolidLookup";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { readCollisionTopology } from "./readCollisionTopology";
import { readCollisionWorldBox } from "./readCollisionWorldBox";
import { tolerance } from "./tolerance";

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
 * author of the assembly states. Parts whose built bounds come that near are
 * searched both ways for a drawn vertex or edge that near to the other's solid
 * or inside it (`findCollisionWitness`). The assembly binding prepares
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
  const parts: Map<string, IAutoMovieSceneCollision.IPart> = new Map();
  const surfaces: Map<string, AutoMovieRenderInspectionGeometry.IPartSurface> =
    new Map();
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
    parts.set(part.uuid, {
      id: part.uuid,
      geometry: { kind: "envelope", bounds: box },
    });
    surfaces.set(part.uuid, {
      read: prepareLazyCollisionSurface(
        budget,
        topology,
        (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
          target
            .fromBufferAttribute(topology.positions, vertex)
            .applyMatrix4(placement),
      ),
      snapshot: true,
    });
    boxes.push({ id: part.uuid, box });
  }
  const solidOf: IFindCollisionWitnessProps["solidOf"] =
    prepareCollisionSolidLookup(parts, surfaces);
  const found: Set<string> = new Set();
  for (let i: number = 0; i < boxes.length; ++i)
    for (let j: number = i + 1; j < boxes.length; ++j) {
      const first: IAutoMovieSubjectBox = boxes[i]!.box;
      const second: IAutoMovieSubjectBox = boxes[j]!.box;
      // The search takes off its own tolerance: one share for each surface and
      // one for the point. Twice that leaves a gap of rounding alone found.
      const rounding: number =
        3 *
        Math.max(
          tolerance(0, first.min, first.max),
          tolerance(0, second.min, second.max),
        );
      const gap: number = (built.fit ?? 0) + 2 * rounding;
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
      const search = (allowed: number): CollisionWitnessOutcome =>
        findCollisionWitness({
          pair: { first: a, second: b },
          surfaces,
          solidOf,
          allowance: (): number => allowed,
          budget: {
            comparisons: null,
            surfaceTriangles: null,
          },
        });
      const near: CollisionWitnessOutcome = search(-gap);
      if (!near.success || near.type !== "witness") continue;
      found.add(a < b ? `${a}|${b}` : `${b}|${a}`);
      const allowed: number = stated?.(a, b) ?? Infinity;
      if (allowed === Infinity) continue;
      const deep: CollisionWitnessOutcome = search(allowed + 2 * rounding);
      if (deep.success && deep.type === "witness")
        overlaps.push({ first: a, second: b, depth: -deep.separation });
    }
  return found;
}
