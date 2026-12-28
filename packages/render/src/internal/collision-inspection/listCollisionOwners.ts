import type * as THREE from "three";

import type { ICollisionPartOwner } from "./ICollisionPartOwner";
import type { ICollisionSceneDeclaration } from "./ICollisionSceneDeclaration";

/**
 * List the jointed bodies by the identities of their collected parts.
 *
 * A part not collected (hidden, past the part allowance) has nothing to grade,
 * and a body none of whose parts was collected is not reported.
 *
 * @param identityOf The identity of a collected part, nothing for any other.
 */
export function listCollisionOwners(
  declarations: readonly ICollisionSceneDeclaration[],
  identityOf: (part: THREE.Object3D) => string | undefined,
): { owners: Map<string, ICollisionPartOwner>; bodies: string[] } {
  const owners: Map<string, ICollisionPartOwner> = new Map();
  const bodies: string[] = [];
  for (const { path: body, jointed } of declarations) {
    let any: boolean = false;
    for (const part of jointed.parts) {
      const id: string | undefined = identityOf(part);
      if (id === undefined) continue;
      owners.set(id, { body, give: jointed.give, depths: new Map() });
      any = true;
    }
    for (const [a, b, depth] of jointed.depths ?? []) {
      const first: string | undefined = identityOf(a);
      const second: string | undefined = identityOf(b);
      if (first === undefined || second === undefined) continue;
      owners.get(first)!.depths.set(second, depth);
      owners.get(second)!.depths.set(first, depth);
    }
    if (any) bodies.push(body);
  }
  return { owners, bodies };
}
