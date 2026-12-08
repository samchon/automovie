import * as THREE from "three";

import { ASSEMBLY_BINDINGS } from "./ASSEMBLY_BINDINGS";
import type { IAssemblyBinding } from "./IAssemblyBinding";
import type { IAssemblyPart } from "./IAssemblyPart";
import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";

/** Read bound members if each still identifies the recorded part under this root. */
export function readBoundAssemblyParts(
  root: THREE.Object3D,
  record: readonly IAssemblyPart[],
): readonly IBoundAssemblyPart[] | undefined {
  const binding: IAssemblyBinding | undefined = ASSEMBLY_BINDINGS.get(root);
  if (binding?.record !== record || binding.members.length !== record.length)
    return undefined;
  for (let i: number = 0; i < record.length; ++i) {
    const { entry, part }: IBoundAssemblyPart = binding.members[i]!;
    if (entry !== record[i] || entry.uuid !== part.uuid) return undefined;
    let ancestor: THREE.Object3D | null = part;
    while (ancestor !== root) {
      if (ancestor === null) return undefined;
      ancestor = ancestor.parent;
    }
  }
  return binding.members;
}
