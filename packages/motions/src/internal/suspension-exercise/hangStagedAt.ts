import type { IHangStaged } from "./IHangStaged";

/**
 * The place staged under a name on a subject.
 *
 * @param staged The hang's staged places.
 * @param subject The entity that owns the site.
 * @param name The staged name.
 * @returns The place, or undefined when none is staged under the name.
 */
export function hangStagedAt(
  staged: readonly IHangStaged[],
  subject: string,
  name: string,
): IHangStaged | undefined {
  return staged.find(
    (place) => place.subject === subject && place.name === name,
  );
}
