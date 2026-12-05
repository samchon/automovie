/** One cycle per beat keeps both players' pump timing on the shared clock. */
export const PUMPS = [
  ["pump1", "pump2"],
  ["pump2", "pump3"],
  ["pump3", "present"],
] as const;
