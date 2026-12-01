import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderCollisionSource } from "../../AutoMovieRenderCollisionSource";
import type { AutoMovieRenderInspectionGeometry } from "../../AutoMovieRenderInspectionGeometry";
import { findCollisionWitness } from "./findCollisionWitness";
import { readCollisionTopology } from "./readCollisionTopology";

/*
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
 * solid or inside it (`findCollisionWitness`). It is read once per model, at
 * its first collection, and kept for the model's record: the built pose never
 * changes, and binding the model again gives a new record.
 * Parameter root: The model root.
 * Returns: Each touching pair as `uuid|uuid`, the smaller first; empty when the
 * model has no built record.
 */
export function readAssemblyContacts(
  root: THREE.Object3D,
): ReadonlySet<string> {
  const built: AutoMovieRenderCollisionSource.IAssemblyBuilt | undefined =
    AutoMovieRenderCollisionSource.assemblyBuilt(root);
  if (built === undefined) return EMPTY;
  const known: ReadonlySet<string> | undefined = CONTACTS.get(built.record);
  if (known !== undefined) return known;
  const contacts: ReadonlySet<string> = touching(built);
  CONTACTS.set(built.record, contacts);
  return contacts;
}

export namespace readAssemblyContacts {
  /*
   * How near two built parts' drawn surfaces come to count as touching,
   * metres: a millimetre, below what a camera resolves of a model, so faces
   * built flush, which rounding can leave a hair apart, count as joined.
   */
  export const TOUCH: number = 0.001;

  /*
   * The key of a pair of parts by their uuids.
   * Parameter a: One part's uuid.
   * Parameter b: The other's.
   * Returns: `uuid|uuid`, the smaller first.
   */
  export function key(a: string, b: string): string {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }
}

/*
 * Each record's touching pairs, read once.
 */
const CONTACTS: WeakMap<object, ReadonlySet<string>> = new WeakMap();

const EMPTY: ReadonlySet<string> = new Set();

/*
 * The touching pairs of a built assembly's plain closed meshes.
 */
function touching(
  built: AutoMovieRenderCollisionSource.IAssemblyBuilt,
): ReadonlySet<string> {
  const budget: readCollisionTopology.ILazySurfaceBudget = {
    posedVertices: Number.MAX_SAFE_INTEGER,
  };
  const parts: Map<string, IAutoMovieSceneCollision.IPart> = new Map();
  const surfaces: Map<string, AutoMovieRenderInspectionGeometry.IPartSurface> =
    new Map();
  const boxes: { id: string; box: IAutoMovieSubjectBox }[] = [];
  for (const { part, built: placement } of built.parts) {
    if (!(part instanceof THREE.Mesh) || part.constructor !== THREE.Mesh)
      continue;
    const topology: readCollisionTopology.ITopology | null =
      readCollisionTopology(part.geometry);
    if (topology === null || !topology.closed) continue;
    const box: IAutoMovieSubjectBox = readCollisionTopology.worldBox(
      topology.bounds,
      placement,
    );
    parts.set(part.uuid, {
      id: part.uuid,
      geometry: { kind: "envelope", bounds: box },
    });
    surfaces.set(part.uuid, {
      read: readCollisionTopology.lazySurface(
        budget,
        topology,
        (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
          target
            .fromBufferAttribute(topology.positions, vertex)
            .applyMatrix4(placement),
      ),
      snapshot: true,
    });
    boxes.push({ id: part.uuid, box: grown(box) });
  }
  const solidOf: findCollisionWitness.IProps["solidOf"] =
    findCollisionWitness.createSolidLookup(parts, surfaces);
  const found: Set<string> = new Set();
  for (let i: number = 0; i < boxes.length; ++i)
    for (let j: number = i + 1; j < boxes.length; ++j) {
      if (
        !AutoMovieEngineGeometry.subjectBoxesOverlap(
          boxes[i]!.box,
          boxes[j]!.box,
        )
      )
        continue;
      const outcome: findCollisionWitness.IOutcome = findCollisionWitness({
        pair: { first: boxes[i]!.id, second: boxes[j]!.id },
        surfaces,
        solidOf,
        allowance: (): number => -readAssemblyContacts.TOUCH,
        budget: {
          comparisons: Number.MAX_SAFE_INTEGER,
          surfaceTriangles: Number.MAX_SAFE_INTEGER,
        },
      });
      if (outcome.success && outcome.type === "witness")
        found.add(readAssemblyContacts.key(boxes[i]!.id, boxes[j]!.id));
    }
  return found;
}

/*
 * A box grown by the touching distance on every side.
 */
function grown(box: IAutoMovieSubjectBox): IAutoMovieSubjectBox {
  return {
    min: {
      x: box.min.x - readAssemblyContacts.TOUCH,
      y: box.min.y - readAssemblyContacts.TOUCH,
      z: box.min.z - readAssemblyContacts.TOUCH,
    },
    max: {
      x: box.max.x + readAssemblyContacts.TOUCH,
      y: box.max.y + readAssemblyContacts.TOUCH,
      z: box.max.z + readAssemblyContacts.TOUCH,
    },
  };
}
