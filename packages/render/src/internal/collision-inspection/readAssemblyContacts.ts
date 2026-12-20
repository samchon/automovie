import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import { TOUCH } from "./TOUCH";
import { findCollisionWitness } from "./findCollisionWitness";
import { growCollisionBox } from "./growCollisionBox";
import { prepareCollisionSolidLookup } from "./prepareCollisionSolidLookup";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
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
 * Each part is a plain mesh's closed drawn surface placed at its built
 * placement relative to the root, so the reading does not depend on where the
 * model stands or what it has done since. Parts whose built bounds overlap are
 * searched both ways for a drawn vertex or edge within `TOUCH` of the other's
 * solid or inside it (`findCollisionWitness`). The assembly binding prepares
 * these pairs from the built geometry for later checks between rigid groups.
 *
 * @param built The parts and their built placements.
 * @returns Each touching pair as `uuid|uuid`, the smaller first.
 */
export function readAssemblyContacts(
  built: AutoMovieRenderCollisionSource.IAssemblyBuilt,
): ReadonlySet<string> {
  const budget: ICollisionSurfaceBudget = {
    posedVertices: Number.MAX_SAFE_INTEGER,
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
    if (topology === null || !topology.closed) continue;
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
    boxes.push({ id: part.uuid, box: growCollisionBox(box) });
  }
  const solidOf: IFindCollisionWitnessProps["solidOf"] =
    prepareCollisionSolidLookup(parts, surfaces);
  const found: Set<string> = new Set();
  for (let i: number = 0; i < boxes.length; ++i)
    for (let j: number = i + 1; j < boxes.length; ++j) {
      if (
        !AutoMovieGeometryMeshInspectionOperations.subjectBoxesOverlap(
          boxes[i]!.box,
          boxes[j]!.box,
        )
      )
        continue;
      const outcome: CollisionWitnessOutcome = findCollisionWitness({
        pair: { first: boxes[i]!.id, second: boxes[j]!.id },
        surfaces,
        solidOf,
        allowance: (): number => -TOUCH,
        budget: {
          comparisons: Number.MAX_SAFE_INTEGER,
          surfaceTriangles: Number.MAX_SAFE_INTEGER,
        },
      });
      if (outcome.success && outcome.type === "witness") {
        const a: string = boxes[i]!.id;
        const b: string = boxes[j]!.id;
        found.add(a < b ? `${a}|${b}` : `${b}|${a}`);
      }
    }
  return found;
}
