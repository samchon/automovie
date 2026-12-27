import type { ICollectedCollisionParts } from "./ICollectedCollisionParts";
import type { ICollisionPartOwner } from "./ICollisionPartOwner";

/**
 * The give two collected parts share: the depth of the pair or else the give
 * of their body, when one jointed body owns both, and zero otherwise.
 *
 * @param result The collection.
 * @param first One part's identity.
 * @param second The other's.
 * @returns Metres.
 */
export function readCollisionAllowance(
  result: ICollectedCollisionParts,
  first: string,
  second: string,
): number {
  const a: ICollisionPartOwner | undefined = result.owners.get(first);
  const b: ICollisionPartOwner | undefined = result.owners.get(second);
  return a !== undefined && b !== undefined && a.body === b.body
    ? (a.depths.get(second) ?? a.give)
    : 0;
}
