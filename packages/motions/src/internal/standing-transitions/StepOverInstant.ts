/** Instants of a step over an obstacle, lead foot first. */
export type StepOverInstant =
  | "start"
  | "prepare"
  | "leadToeOff"
  | "leadContact"
  | "trailToeOff"
  | "trailContact"
  | "end";
