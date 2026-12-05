/*
 * The polo stroke's form: its phases, its key angles and the measures that
 * bound them.
 */
/**
 * The phases' durations, seconds (provisional stage readings of a polo
 * swing).
 */
export const HUMAN_POLO_FORM_PHASES: Readonly<Record<PHASESEntryItem, number>> = {
  lean: 0.4,
  takeAway: 0.5,
  down: 0.4,
  follow: 0.35,
  settle: 0.6,
};

/**
 * The alternatives of `PHASESEntryItem`'s site.
 */
type PHASESEntryItem = "lean" | "takeAway" | "down" | "follow" | "settle";
