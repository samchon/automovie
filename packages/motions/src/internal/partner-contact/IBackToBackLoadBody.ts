import type { IBackToBackLoadMassModel } from "./IBackToBackLoadMassModel";

/**
 * The body's whole mass and its segments' masses.
 */
export interface IBackToBackLoadBody {
  /**
   * The mass model, made with the body.
   */
  massModel: IBackToBackLoadMassModel;
}
