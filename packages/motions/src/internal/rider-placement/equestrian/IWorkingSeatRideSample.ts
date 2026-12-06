import type { IWorkingSeatRidePlanWritten } from "./IWorkingSeatRidePlanWritten";

/**
 * A written ride posture, marked when the working seat selected it as a fresh
 * candidate the reader must copy before handing it out.
 */
export interface IWorkingSeatRideSample extends IWorkingSeatRidePlanWritten {
  readonly selected?: true;
}
