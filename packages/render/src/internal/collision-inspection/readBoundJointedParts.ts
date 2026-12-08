import type * as THREE from "three";

import type { IJointedBinding } from "./IJointedBinding";
import type { IJointedRecord } from "./IJointedRecord";
import { JOINTED_BINDINGS } from "./JOINTED_BINDINGS";

/**
 * Read bound jointed-body parts if every recorded member still sits under
 * `root` with its recorded UUID.
 */
export function readBoundJointedParts(
  root: THREE.Object3D,
  record: IJointedRecord,
): IJointedBinding | undefined {
  const binding: IJointedBinding | undefined = JOINTED_BINDINGS.get(root);
  if (
    binding?.record !== record ||
    binding.parts.length !== record.parts.length
  )
    return undefined;
  for (let i: number = 0; i < record.parts.length; ++i) {
    const part: THREE.Object3D = binding.parts[i]!;
    if (part.uuid !== record.parts[i]) return undefined;
    let ancestor: THREE.Object3D | null = part;
    while (ancestor !== root) {
      if (ancestor === null) return undefined;
      ancestor = ancestor.parent;
    }
  }
  return binding;
}
