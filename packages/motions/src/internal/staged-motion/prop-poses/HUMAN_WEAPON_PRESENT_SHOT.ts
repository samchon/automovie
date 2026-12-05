/**
 * The trigger press, the rise to the recoil's peak and the return onto the
 * line, seconds (provisional).
 */
export const HUMAN_WEAPON_PRESENT_SHOT: Readonly<Record<SHOTEntryItem, number>> = {
  press: 0.1,
  rise: 0.07,
  recover: 0.25,
};

/**
 * The alternatives of `SHOTEntryItem`'s site.
 */
type SHOTEntryItem = "press" | "rise" | "recover";
