import type { IHumanQuadraticPreparationPrepared } from "./IHumanQuadraticPreparationPrepared";

/**
 * A caller's record of its last preparation (a session's, a fixed model's),
 * which `scaled` reads as its candidate and replaces.
 */
export interface IHumanQuadraticPreparationOwner {
  /**
   * The last preparation `scaled` made or reused for this caller.
   */
  prepared?: IHumanQuadraticPreparationPrepared;
}
