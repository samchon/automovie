/**
 * The wrist's deviation range, degrees: radial 20, ulnar 30 (the AAOS normal
 * ranges, read through secondary summaries). The top of the backswing cocks
 * the wrist to the radial end, the double pendulum's hinge.
 */
export const HUMAN_POLO_FORM_DEVIATION: Readonly<Record<DEVIATIONEntryItem, number>> = {
  radial: 20,
  ulnar: 30,
};

/**
 * The alternatives of `DEVIATIONEntryItem`'s site.
 */
type DEVIATIONEntryItem = "radial" | "ulnar";
