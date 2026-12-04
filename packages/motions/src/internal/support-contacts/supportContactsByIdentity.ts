import type { ISupportContactPlaced } from "../../compose/locomotion/ISupportContactPlaced";

/*
 * Contacts by their identity, the first of each; undefined where none of them
 * has it.
 * Parameter contacts: The contacts.
 * Returns: The contacts by identity.
 */
export function supportContactsByIdentity(
  contacts: readonly ISupportContactPlaced[],
): readonly (ISupportContactPlaced | undefined)[] {
  const out: (ISupportContactPlaced | undefined)[] = [];
  for (const contact of contacts)
    if (out[contact.identity] === undefined) out[contact.identity] = contact;
  return out;
}
