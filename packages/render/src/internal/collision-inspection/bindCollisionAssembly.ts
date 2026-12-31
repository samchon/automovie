import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isMesh } from "../three-kinds/isMesh";
import { ASSEMBLY } from "./ASSEMBLY";
import { ASSEMBLY_BINDINGS } from "./ASSEMBLY_BINDINGS";
import { ASSEMBLY_CONTACTS } from "./ASSEMBLY_CONTACTS";
import { ASSEMBLY_FIT } from "./ASSEMBLY_FIT";
import type { IAssemblyOverlap } from "./IAssemblyOverlap";
import type { IAssemblyPart } from "./IAssemblyPart";
import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";
import { RECORDED_PART } from "./RECORDED_PART";
import { bindCollisionGeometry } from "./bindCollisionGeometry";
import { readAssemblyContacts } from "./readAssemblyContacts";

/**
 * Record part placements relative to the root as built, stamping each part
 * with its uuid so a clone of the assembly resolves its own copies.
 *
 * @param fit The gap at which two parts still count as joined, metres.
 * @param stated The metres that two parts, by uuid, may lie in each other as built.
 *   Without it no overlap is looked for.
 * @param contacts The pairs that touch as built, `uuid|uuid` with the smaller first,
 *   where they are known. The parts are then not compared.
 * @returns The pairs that lie deeper in each other than `stated` says, and those of which
 *   that is not decided.
 */
export function bindCollisionAssembly(
  root: THREE.Object3D,
  parts: Iterable<THREE.Object3D>,
  fit: number = 0,
  stated?: (first: string, second: string) => number,
  contacts?: ReadonlySet<string>,
): readonly IAssemblyOverlap[] {
  if (fit < 0) throw new RangeError("An assembly's fit must not be negative");
  updateWorldPlacement(root, true);
  const inverse: THREE.Matrix4 = root.matrixWorld.clone().invert();
  const record: IAssemblyPart[] = [];
  const built: AutoMovieRenderCollisionSource.IAssemblyBuilt["parts"][number][] = [];
  const members: IBoundAssemblyPart[] = [];
  for (const part of parts) {
    if (isMesh(part)) bindCollisionGeometry(part.geometry);
    part.userData[RECORDED_PART] = part.uuid;
    const placement: THREE.Matrix4 = inverse.clone().multiply(part.matrixWorld);
    const entry: IAssemblyPart = {
      uuid: part.uuid,
      built: placement.toArray(),
    };
    record.push(entry);
    built.push({ part, built: placement });
    members.push({ entry, part, inverseBuilt: placement.clone().invert() });
  }
  const overlaps: IAssemblyOverlap[] = [];
  Object.defineProperty(record, ASSEMBLY_CONTACTS, {
    value:
      contacts ??
      (built.length > 1
        ? readAssemblyContacts({ record, parts: built, fit }, stated, overlaps)
        : new Set<string>()),
  });
  root.userData[ASSEMBLY] = record;
  if (fit === 0) delete root.userData[ASSEMBLY_FIT];
  else root.userData[ASSEMBLY_FIT] = fit;
  ASSEMBLY_BINDINGS.set(root, { record, members });
  return overlaps;
}
