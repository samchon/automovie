/** Phases of a held wheel's withdrawal from and remount onto its hub. */
export type WheelReseatPhase =
  | "bracing"
  | "supported"
  | "removed"
  | "returning"
  | "mounted"
  | "handsClear";
