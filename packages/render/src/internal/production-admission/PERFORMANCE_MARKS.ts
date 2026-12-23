import type { IPerformanceMark } from "./IPerformanceMark";

/**
 * The kinds of mark drawn from a film's performance, with the reader that makes
 * each. The list a film declares and the readers a request binds both come from
 * this table.
 */
export const PERFORMANCE_MARKS: readonly IPerformanceMark[] = [
  { kind: "joint", reader: "skeleton" },
  { kind: "bone", reader: "skeleton" },
  { kind: "contact", reader: "contact" },
  { kind: "contact/clamped", reader: "contact", needs: "maximumArrowLength" },
  { kind: "support/allocated", reader: "support", needs: "supports" },
  { kind: "support/shortfall", reader: "support", needs: "supports" },
];
