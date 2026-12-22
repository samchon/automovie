import type { IndexedClothMoment } from "./IndexedClothMoment";

/** Find the feature pairs of one cloth whose swept bounds meet, in slot order. */
export interface IClothNeighbours {
  /** Take the feature bounds of a pass from its start. */
  begin: (moment: IndexedClothMoment) => void;

  /**
   * Visit the faces without `point` whose bounds at the pass start meet the
   * point's current bounds.
   */
  faces: (point: number, visit: (face: number) => void) => void;

  /**
   * Visit the edges after `edge` that share no particle with it, and whose
   * bounds at the pass start meet its current bounds.
   */
  edges: (edge: number, visit: (other: number) => void) => void;
}
