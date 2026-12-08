import type { ISupportContactPlaced } from "./ISupportContactPlaced";

/**
 * The hands and feet among the contacts both keys hold, one per limb in contact
 * order.
 */
export function heldLimbs(
  contacts: readonly ISupportContactPlaced[],
): readonly ISupportContactPlaced[] {
  const ends: readonly ISupportContactPlaced[] = contacts.filter(
    ({ part }: ISupportContactPlaced): boolean =>
      part.endsWith("Hand") || part.endsWith("Foot"),
  );
  const firsts: (ISupportContactPlaced | undefined)[] = [];
  for (const contact of ends)
    if (firsts[contact.limb] === undefined) firsts[contact.limb] = contact;
  return ends.filter(
    (contact: ISupportContactPlaced): boolean =>
      firsts[contact.limb] === contact,
  );
}
