import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import { readAssemblyContacts } from "./readAssemblyContacts";
import { bindCollisionGeometry } from "./bindCollisionGeometry";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import type { IAssemblyPart } from "./IAssemblyPart";
import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";
import { ASSEMBLY_CONTACTS } from "./ASSEMBLY_CONTACTS";
import { ASSEMBLY } from "./ASSEMBLY";
import { ASSEMBLY_BINDINGS } from "./ASSEMBLY_BINDINGS";

/** Record part placements relative to the root as built. */
export function bindCollisionAssembly(
  root: THREE.Object3D,
  parts: Iterable<THREE.Object3D>,
): void {
  root.updateWorldMatrix(true, true);
  const inverse: THREE.Matrix4 = root.matrixWorld.clone().invert();
  const record: IAssemblyPart[] = [];
  const built: AutoMovieRenderCollisionSource.IAssemblyBuilt["parts"][number][] = [];
  const members: IBoundAssemblyPart[] = [];
  for (const part of parts) {
    if (AutoMovieRenderThreeKind.isMesh(part))
      bindCollisionGeometry(part.geometry);
    const placement: THREE.Matrix4 = inverse.clone().multiply(
      part.matrixWorld,
    );
    const entry: IAssemblyPart = {
      uuid: part.uuid,
      built: placement.toArray(),
    };
    record.push(entry);
    built.push({ part, built: placement });
    members.push({ entry, part, inverseBuilt: placement.clone().invert() });
  }
  Object.defineProperty(record, ASSEMBLY_CONTACTS, {
    value: built.length > 1
      ? readAssemblyContacts({ record, parts: built })
      : new Set<string>(),
  });
  root.userData[ASSEMBLY] = record;
  ASSEMBLY_BINDINGS.set(root, { record, members });
}
