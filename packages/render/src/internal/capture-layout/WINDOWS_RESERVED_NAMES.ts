/**
 * Windows reserved device names, matched case-insensitively against a stem's
 * first dot-separated segment, because Windows reserves them with any
 * extension.
 */
export const WINDOWS_RESERVED_NAMES: ReadonlySet<string> = new Set<string>([
  "con",
  "prn",
  "aux",
  "nul",
  "com1",
  "com2",
  "com3",
  "com4",
  "com5",
  "com6",
  "com7",
  "com8",
  "com9",
  "lpt1",
  "lpt2",
  "lpt3",
  "lpt4",
  "lpt5",
  "lpt6",
  "lpt7",
  "lpt8",
  "lpt9",
]);
