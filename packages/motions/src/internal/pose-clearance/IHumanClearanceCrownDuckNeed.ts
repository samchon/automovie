/**
 * The duck a crown sample needs to clear an opening's top.
 */
export interface IHumanClearanceCrownDuckNeed {
  /** The action second sampled. */
  at: number;

  /**
   * The least share of the bow that clears the top there, 0 to 1.
   *
   * @minimum 0
   * @maximum 1
   */
  ratio: number;
}
