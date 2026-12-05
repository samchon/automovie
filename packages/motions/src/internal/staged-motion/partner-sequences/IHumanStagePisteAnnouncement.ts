import type { IHumanStagePisteResult } from "./IHumanStagePisteResult";

/**
 * The screenplay's result at its actual film time.
 */
export interface IHumanStagePisteAnnouncement {
  /**
   * Absolute film seconds of the decisive instant that scores or closes the
   * exchange.
   */
  time: number;

  /**
   * Result from the screenplay.
   */
  result: IHumanStagePisteResult;
}
