import type * as THREE from "three";

import type { ICollisionSceneWalk } from "./ICollisionSceneWalk";
import { readCollisionAssemblyContacts } from "./readCollisionAssemblyContacts";

/**
 * List the pairs of objects that are never checked against each other.
 *
 * They are the pairs that a jointed body declares, and of a built model some of
 * whose parts moved apart (a turned hinge) the pairs of two groups that touched
 * as built, under MoveIt's default-pose rule. Every other pair of two groups is
 * checked.
 */
export function* listCollisionExclusions(
  walk: Pick<ICollisionSceneWalk, "declarations" | "assemblies">,
): Generator<readonly [THREE.Object3D, THREE.Object3D], void> {
  for (const { jointed } of walk.declarations) yield* jointed.exclusions;
  for (const { root, groups } of walk.assemblies) {
    if (groups.length < 2) continue;
    const contacts: ReadonlySet<string> | undefined =
      readCollisionAssemblyContacts(root);
    if (contacts === undefined || contacts.size === 0) continue;
    const members: Map<string, IGroupedPart> = new Map();
    groups.forEach((set: ReadonlySet<THREE.Object3D>, group: number): void => {
      for (const part of set) members.set(part.uuid, { part, group });
    });
    for (const pair of contacts) {
      const [first, second] = pair.split("|");
      const a: IGroupedPart | undefined = members.get(first!);
      const b: IGroupedPart | undefined = members.get(second!);
      if (a !== undefined && b !== undefined && a.group !== b.group)
        yield [a.part, b.part];
    }
  }
}

/** A part of a built model and the index of its rigid group. */
interface IGroupedPart {
  readonly part: THREE.Object3D;
  readonly group: number;
}
