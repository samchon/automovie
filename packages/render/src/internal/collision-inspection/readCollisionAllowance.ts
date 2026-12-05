import type { ICollectedCollisionParts } from "./ICollectedCollisionParts";
import type { ICollisionPartOwner } from "./ICollisionPartOwner";

/**
 * The give two collected parts share: their body's, when one jointed body
 * owns both, else zero.
 * Parameter result: The collection.
 * Parameter first: One part's identity.
 * Parameter second: The other's.
 * Returns: Metres.
 */
export function readCollisionAllowance(result: ICollectedCollisionParts, first: string, second: string): number {
  const a: ICollisionPartOwner | undefined = result.owners.get(first);
  const b: ICollisionPartOwner | undefined = result.owners.get(second);
  return a !== undefined && b !== undefined && a.body === b.body ? a.give : 0;
}
