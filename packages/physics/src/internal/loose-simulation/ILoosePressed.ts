import type { ILooseSunken } from "./ILooseSunken";

/** A place that stands for a piece of the surface on which two solids press each other. */
export interface ILoosePressed extends ILooseSunken {
  /** Even area that carries as much under the whole depth, square metres. */
  readonly area: number;

  /** Square metres by which that area grows for each metre of depth. */
  readonly growth: number;

  /** Radius with which both curve apart there, metres. 0 for a flat piece, an edge and a sharp corner. */
  readonly round: number;
}
