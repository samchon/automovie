import type { ReadSwing } from "./ReadSwing";

/**
 * A scheduled swing: its heel strike, action seconds, and its reader.
 */
export interface IScheduled {
  on: number;
  read: ReadSwing;
}
