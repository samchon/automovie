import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";

/** A polygon drawing's part-colour replacement and its retirement hooks. */
export interface IHumanPolygonPalette {
  /**
   * Validate and replace colours; undefined restores the borrowed clay.
   */
  setPartColors: (colors?: Readonly<Record<string, number>>) => void;

  /**
   * Original sticky replacement cause for the drawing's outer collector.
   */
  readonly failure: IPrimaryFailure | undefined;

  /**
   * Attempt current materials once under the caller's sticky disposal guard.
   */
  dispose: () => void;

  /**
   * Drop pool references only after the whole drawing retired successfully.
   */
  completeRetirement: () => void;
}
