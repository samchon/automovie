import type { ILooseMatter } from "./ILooseMatter";
import { writeMesh } from "./writeMesh";

/** Write the mesh of a part as the head of its memory. A mesh that is that of the rig has no numbers. */
export function packMesh({ declared, mesh }: ILooseMatter): readonly number[] {
  if (
    mesh.count === declared.rest.length / 3 &&
    mesh.sides.length + mesh.laid.length + mesh.parted.length === 0
  )
    return [0];
  return writeMesh(mesh);
}
