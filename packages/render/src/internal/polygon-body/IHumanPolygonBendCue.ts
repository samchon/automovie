import type { IHumanPolygonCueTiming } from "./IHumanPolygonCueTiming";

/**
 * A live bend about the current bone.
 */
export interface IHumanPolygonBendCue extends IHumanPolygonCueTiming {
  /** Discriminates a bend. */
  kind: "bend";

  /** The bent bone. */
  bone: string;
}
