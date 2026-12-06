import type { IDrawPlacement } from "./IDrawPlacement";

/** End the current inspection before the host places the scene itself. */
export function restoreDrawPlacement(placement: IDrawPlacement): void {
  placement.applied?.restore();
  placement.applied = null;
}
