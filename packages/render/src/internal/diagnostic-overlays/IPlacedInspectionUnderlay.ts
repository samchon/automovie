import type { IInspectionUnderlayPlacement } from "./IInspectionUnderlayPlacement";

/** Where a reference image is laid, and what differs from the request. */
export interface IPlacedInspectionUnderlay {
  /** Its place on the floor, or null when no image can be laid. */
  readonly placement: IInspectionUnderlayPlacement | null;

  /** What was asked for and what is laid instead, or null when it is laid as asked. */
  readonly problem: string | null;
}
